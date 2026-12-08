import { Conflito, Invalido, NaoEncontrado } from "../erros";
import type { Relogio } from "./clock";
import { colunasPresentes } from "./mapeamento";
import {
  type DefRecurso,
  type Entrada,
  MSG_CONFLITO_UNICO,
  MSG_CONFLITO_VERSAO,
  type OpcoesListar,
  proximaVersao,
  type Registro,
  type Repositorio,
} from "./repositorio";

/** Repositório em memória: mesmo contrato do D1, para testar serviços sem banco. */
export class MemoriaRepositorio implements Repositorio {
  private readonly linhas = new Map<number, Registro>();
  private proximoId = 1;

  constructor(
    private readonly def: DefRecurso,
    private readonly relogio: Relogio,
  ) {}

  async listar(opcoes: OpcoesListar = {}): Promise<Registro[]> {
    const ordem = opcoes.ordem ?? (this.def.ordenavel ? "ordem" : "data");
    const todas = [...this.linhas.values()].filter(
      (r) => opcoes.incluirExcluidos || r.excluido_em === null,
    );
    const copia = todas.map((r) => ({ ...r }));
    if (ordem === "ordem" && this.def.ordenavel) {
      return copia.sort((a, b) => Number(a["ordem"]) - Number(b["ordem"]) || a.id - b.id);
    }
    return copia.sort((a, b) =>
      a.criado_em === b.criado_em ? b.id - a.id : a.criado_em < b.criado_em ? 1 : -1,
    );
  }

  async obter(id: number): Promise<Registro> {
    const r = this.linhas.get(id);
    if (!r) throw new NaoEncontrado();
    return { ...r };
  }

  async criar(entrada: Entrada): Promise<Registro> {
    const dados: Entrada = { ...entrada };
    if (this.def.ordenavel && !("ordem" in dados)) {
      dados["ordem"] = Math.max(0, ...[...this.linhas.values()].map((r) => Number(r["ordem"]))) + 1;
    }
    this.exigirUnicos(dados);
    const agora = this.relogio.agora().toISOString();
    const registro: Registro = {
      id: this.proximoId++,
      criado_em: agora,
      atualizado_em: agora,
      excluido_em: null,
    };
    for (const c of this.def.colunas) registro[c] = dados[c] === undefined ? null : dados[c];
    this.linhas.set(registro.id, registro);
    return { ...registro };
  }

  async atualizar(id: number, entrada: Partial<Entrada>, esperado: string): Promise<Registro> {
    const atual = this.linhas.get(id);
    if (!atual) throw new NaoEncontrado();
    if (atual.atualizado_em !== esperado)
      throw new Conflito(MSG_CONFLITO_VERSAO, "versao_desatualizada");
    this.exigirUnicos(entrada, id);
    for (const c of colunasPresentes(this.def, entrada)) atual[c] = entrada[c];
    atual.atualizado_em = proximaVersao(this.relogio.agora(), esperado);
    return { ...atual };
  }

  async excluir(id: number): Promise<void> {
    this.marcar(id, this.relogio.agora().toISOString());
  }

  async restaurar(id: number): Promise<void> {
    this.marcar(id, null);
  }

  async reordenar(ids: number[]): Promise<void> {
    if (!this.def.ordenavel) throw new Invalido({ ordem: "Este tipo de item não tem ordem." });
    ids.forEach((id, i) => {
      const r = this.linhas.get(id);
      if (r) r["ordem"] = i + 1;
    });
  }

  async contarOnde(campo: string, valor: unknown): Promise<number> {
    if (!this.def.colunas.includes(campo)) throw new Invalido({ campo: "Campo desconhecido." });
    return [...this.linhas.values()].filter((r) => r.excluido_em === null && r[campo] === valor)
      .length;
  }

  async listarExcluidos(): Promise<Registro[]> {
    return [...this.linhas.values()]
      .filter((r) => r.excluido_em !== null)
      .sort((a, b) => String(b.excluido_em).localeCompare(String(a.excluido_em)) || b.id - a.id)
      .map((r) => ({ ...r }));
  }

  async apagarDeVez(corte: string): Promise<number> {
    let n = 0;
    for (const [id, r] of this.linhas) {
      if (r.excluido_em !== null && r.excluido_em < corte) {
        this.linhas.delete(id);
        n++;
      }
    }
    return n;
  }

  private marcar(id: number, quando: string | null): void {
    const r = this.linhas.get(id);
    if (!r) throw new NaoEncontrado();
    r.excluido_em = quando;
  }

  private exigirUnicos(dados: Partial<Entrada>, ignorarId?: number): void {
    for (const campo of this.def.unicos ?? []) {
      if (dados[campo] === undefined) continue;
      const repetido = [...this.linhas.values()].some(
        (r) => r.id !== ignorarId && r[campo] === dados[campo],
      );
      if (repetido) throw new Conflito(MSG_CONFLITO_UNICO);
    }
  }
}
