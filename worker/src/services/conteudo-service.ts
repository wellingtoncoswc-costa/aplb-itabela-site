import { slugify } from "@aplb/shared/schemas";
import { Conflito, Invalido, MSG_PERFIL, NaoEncontrado, Proibido } from "../erros";
import type { CachePaginas } from "../infra/cache";
import type { Relogio } from "../infra/clock";
import { hashSenha } from "../infra/senha";
import type { Entrada, Registro } from "../infra/repositorio";
import type { Acessos } from "../repos/acessos";
import type { Credenciais, UsuarioSessao } from "../repos/auth";
import { validarSenha } from "./senha-politica";
import type { Historico, Versao } from "../repos/historico";
import { NOMES_RECURSOS, type NomeRecurso, RECURSOS } from "../repos/recursos";
import type { Repos } from "./site-service";
import { sanitizarHtml } from "./sanitizar";

export type Ator = UsuarioSessao;

export type DepsConteudo = {
  repos: Repos;
  clock: Relogio;
  historico: Historico;
  cache: CachePaginas;
  credenciais: Credenciais;
  acessos: Acessos;
};

/** Campos com HTML escrito no editor de texto. */
const CAMPOS_HTML = ["corpo", "resposta"] as const;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/**
 * Regras comuns a todo conteúdo editável: validação, histórico, limpeza de HTML e atualização do site.
 * Cada recurso com regra própria herda esta classe e sobrescreve os ganchos (Template Method).
 */
export class ConteudoService {
  protected readonly def;
  protected readonly repo;

  constructor(
    protected readonly nome: NomeRecurso,
    protected readonly deps: DepsConteudo,
  ) {
    this.def = RECURSOS[nome];
    this.repo = deps.repos[nome];
  }

  // ---- ganchos -------------------------------------------------------------

  /** Última chance de ajustar os dados já validados. `atual` é nulo na criação. */
  protected async antesDeSalvar(
    dados: Entrada,
    atual: Registro | null,
    _ator: Ator,
  ): Promise<Entrada> {
    const saida = { ...dados };
    for (const campo of CAMPOS_HTML) {
      if (typeof saida[campo] === "string") saida[campo] = await sanitizarHtml(saida[campo]);
    }
    if (atual === null && this.def.unicos?.includes("slug") && !saida["slug"]) {
      saida["slug"] = await this.slugLivre(String(saida["titulo"] ?? saida["nome"] ?? ""));
    }
    return saida;
  }

  protected async depoisDeSalvar(
    _registro: Registro,
    _dados: Entrada,
    _ator: Ator,
  ): Promise<void> {}

  /** Lança Conflito para impedir a exclusão (ex.: categoria que ainda tem documentos). */
  protected async antesDeExcluir(_atual: Registro, _ator: Ator): Promise<void> {}

  // ---- operações -----------------------------------------------------------

  async listar(ator: Ator): Promise<Registro[]> {
    this.exigirPerfil(ator);
    return this.repo.listar();
  }

  async obter(id: number, ator: Ator): Promise<Registro> {
    this.exigirPerfil(ator);
    return this.repo.obter(id);
  }

  async criar(corpo: unknown, ator: Ator): Promise<Registro> {
    this.exigirPerfil(ator);
    const bruto = comoObjeto(corpo);
    let dados = this.validar(bruto);
    // Item novo entra no fim da lista, a menos que a pessoa tenha escolhido a posição.
    if (this.def.ordenavel && !("ordem" in bruto)) delete dados["ordem"];
    dados = await this.antesDeSalvar(dados, null, ator);
    const criado = await this.repo.criar(dados);
    await this.deps.historico.registrar(this.nome, criado.id, "criar", null, ator.id);
    await this.depoisDeSalvar(criado, dados, ator);
    await this.deps.cache.purgarTudo();
    return criado;
  }

  async atualizar(id: number, corpo: unknown, ator: Ator): Promise<Registro> {
    this.exigirPerfil(ator);
    const bruto = comoObjeto(corpo);
    const esperado = bruto["atualizado_em"];
    if (typeof esperado !== "string" || esperado === "") {
      throw new Invalido(
        { atualizado_em: "Falta a versão do item." },
        "Falta a versão do item. Recarregue a página e tente de novo.",
      );
    }
    const atual = await this.obterVivo(id);
    // Só vale o que veio no pedido: campos ausentes (ex.: a posição) não voltam ao valor padrão.
    const enviados = Object.fromEntries(
      Object.entries(this.validar(bruto)).filter(([campo]) => campo in bruto),
    );
    const dados = await this.antesDeSalvar(enviados, atual, ator);
    const salvo = await this.repo.atualizar(id, dados, esperado);
    await this.deps.historico.registrar(this.nome, id, "atualizar", atual, ator.id);
    await this.depoisDeSalvar(salvo, dados, ator);
    await this.deps.cache.purgarTudo();
    return salvo;
  }

  async excluir(id: number, ator: Ator): Promise<void> {
    this.exigirPerfil(ator);
    const atual = await this.obterVivo(id);
    await this.antesDeExcluir(atual, ator);
    await this.repo.excluir(id);
    await this.deps.historico.registrar(this.nome, id, "excluir", atual, ator.id);
    await this.deps.cache.purgarTudo();
  }

  async restaurar(id: number, ator: Ator): Promise<Registro> {
    this.exigirPerfil(ator);
    const atual = await this.repo.obter(id);
    if (atual.excluido_em === null) return atual;
    await this.repo.restaurar(id);
    await this.deps.historico.registrar(this.nome, id, "restaurar", atual, ator.id);
    await this.deps.cache.purgarTudo();
    return this.repo.obter(id);
  }

  async reordenar(ids: number[], ator: Ator): Promise<void> {
    this.exigirPerfil(ator);
    await this.repo.reordenar(ids);
    await this.deps.cache.purgarTudo();
  }

  async versoes(id: number, ator: Ator): Promise<Versao[]> {
    this.exigirPerfil(ator);
    await this.repo.obter(id);
    return this.deps.historico.versoes(this.nome, id);
  }

  /** Volta o item ao estado anterior à ação registrada (e a própria volta fica no histórico). */
  async desfazer(versao: Versao, ator: Ator): Promise<Registro> {
    this.exigirPerfil(ator);
    if (versao.tabela !== this.nome) throw new NaoEncontrado("Não encontramos esta versão.");
    const id = versao.registro_id;
    switch (versao.acao) {
      case "criar":
      case "restaurar":
        await this.excluir(id, ator);
        break;
      case "excluir":
        await this.restaurar(id, ator);
        break;
      case "atualizar": {
        const atual = await this.obterVivo(id);
        const anterior = versao.dados_anteriores ?? {};
        await this.repo.atualizar(id, anterior, atual.atualizado_em);
        await this.deps.historico.registrar(this.nome, id, "atualizar", atual, ator.id);
        await this.deps.cache.purgarTudo();
        break;
      }
    }
    return this.repo.obter(id);
  }

  // ---- apoio ---------------------------------------------------------------

  protected exigirPerfil(ator: Ator): void {
    if (this.def.perfil === "admin" && ator.perfil !== "admin") throw new Proibido(MSG_PERFIL);
  }

  protected async obterVivo(id: number): Promise<Registro> {
    const r = await this.repo.obter(id);
    if (r.excluido_em !== null) throw new NaoEncontrado();
    return r;
  }

  private validar(bruto: Entrada): Entrada {
    const lido = this.def.entrada.safeParse(bruto);
    if (lido.success) return lido.data as Entrada;
    const campos: Record<string, string> = {};
    for (const problema of lido.error.issues) {
      const caminho = problema.path.join(".");
      if (!(caminho in campos)) campos[caminho] = problema.message;
    }
    throw new Invalido(campos, lido.error.issues[0]?.message ?? "Confira os campos destacados.");
  }

  /** Endereço único: repete com -2, -3… e considera também o que está na lixeira. */
  protected async slugLivre(texto: string): Promise<string> {
    const base = slugify(texto) || "item";
    const usados = new Set(
      (await this.repo.listar({ incluirExcluidos: true })).map((r) => String(r["slug"])),
    );
    let candidato = base;
    for (let n = 2; usados.has(candidato); n++) candidato = `${base}-${n}`;
    return candidato;
  }
}

function comoObjeto(corpo: unknown): Entrada {
  if (typeof corpo !== "object" || corpo === null || Array.isArray(corpo)) {
    throw new Invalido({}, "O pedido veio vazio ou ilegível. Recarregue a página e tente de novo.");
  }
  return corpo as Entrada;
}

// ---- recursos com regra própria ----------------------------------------------

class NoticiaService extends ConteudoService {
  protected override async antesDeSalvar(dados: Entrada, atual: Registro | null, ator: Ator) {
    const saida = await super.antesDeSalvar(dados, atual, ator);
    if (atual === null) saida["autor_id"] = ator.id;
    const status = saida["status"] ?? atual?.["status"];
    const publicarEm = saida["publicar_em"] ?? atual?.["publicar_em"];
    if (status === "publicado" && !publicarEm) {
      saida["publicar_em"] = this.deps.clock.agora().toISOString();
    }
    return saida;
  }
}

class CategoriaService extends ConteudoService {
  protected override async antesDeExcluir(atual: Registro) {
    const n = await this.deps.repos.documentos.contarOnde("categoria_id", atual.id);
    if (n > 0) {
      throw new Conflito(
        `Esta categoria tem ${plural(n, "documento", "documentos")}. Mova-os antes de excluir.`,
      );
    }
  }
}

class MenuService extends ConteudoService {
  protected override async antesDeSalvar(dados: Entrada, atual: Registro | null, ator: Ator) {
    if (atual !== null && dados["pai_id"] === atual.id) {
      throw new Invalido({ pai_id: "Um item não pode ficar dentro dele mesmo." });
    }
    return super.antesDeSalvar(dados, atual, ator);
  }

  protected override async antesDeExcluir(atual: Registro) {
    const n = await this.repo.contarOnde("pai_id", atual.id);
    if (n > 0) {
      throw new Conflito(
        `Este item tem ${plural(n, "subitem", "subitens")}. Mova-os antes de excluir.`,
      );
    }
  }
}

class MensagemPainelService extends ConteudoService {
  /** Abrir um pedido de filiação (tem dados pessoais) deixa um rastro de quem abriu. */
  override async obter(id: number, ator: Ator): Promise<Registro> {
    const registro = await super.obter(id, ator);
    if (registro["tipo"] === "filiacao") await this.deps.acessos.registrar(id, ator.id);
    return registro;
  }

  protected override async antesDeSalvar(dados: Entrada, atual: Registro | null, ator: Ator) {
    if (atual === null) {
      throw new Invalido({}, "As mensagens chegam pelo formulário do site e não são criadas aqui.");
    }
    return super.antesDeSalvar(dados, atual, ator);
  }
}

class UsuarioService extends ConteudoService {
  protected override async antesDeSalvar(dados: Entrada, atual: Registro | null, ator: Ator) {
    if (atual === null && !dados["senha"]) {
      throw new Invalido({ senha: "Defina uma senha com pelo menos 10 caracteres" });
    }
    if (typeof dados["senha"] === "string" && dados["senha"] !== "") {
      const email = String(dados["email"] ?? atual?.["email"] ?? "");
      const problema = validarSenha(dados["senha"], { email });
      if (problema) throw new Invalido({ senha: problema }, problema);
    }
    if (
      atual?.id === ator.id &&
      (dados["ativo"] === false || (dados["perfil"] ?? "admin") !== "admin")
    ) {
      throw new Conflito("Você não pode desativar nem rebaixar o seu próprio acesso.");
    }
    return super.antesDeSalvar(dados, atual, ator);
  }

  protected override async depoisDeSalvar(registro: Registro, dados: Entrada) {
    if (typeof dados["senha"] === "string" && dados["senha"] !== "") {
      await this.deps.credenciais.definirSenha(registro.id, await hashSenha(dados["senha"]));
    }
  }

  protected override async antesDeExcluir(atual: Registro, ator: Ator) {
    if (atual.id === ator.id) throw new Conflito("Você não pode excluir o seu próprio acesso.");
  }
}

const ESPECIAIS: Partial<
  Record<NomeRecurso, new (nome: NomeRecurso, deps: DepsConteudo) => ConteudoService>
> = {
  noticias: NoticiaService,
  doc_categorias: CategoriaService,
  menu: MenuService,
  mensagens: MensagemPainelService,
  usuarios: UsuarioService,
};

/** Um serviço por recurso; o catálogo de recursos é a única lista. */
export function criarServicosConteudo(deps: DepsConteudo): Record<NomeRecurso, ConteudoService> {
  return Object.fromEntries(
    NOMES_RECURSOS.map((nome) => [nome, new (ESPECIAIS[nome] ?? ConteudoService)(nome, deps)]),
  ) as Record<NomeRecurso, ConteudoService>;
}
