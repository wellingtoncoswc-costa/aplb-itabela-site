import type { Relogio } from "../infra/clock";
import { gravarChave, lerChave } from "../repos/config";
import { NOMES_RECURSOS, type NomeRecurso, RECURSOS } from "../repos/recursos";
import type { Ator } from "./conteudo-service";
import type { Repos } from "./site-service";

export const DIAS_NA_LIXEIRA = 30;

export type ItemLixeira = {
  recurso: NomeRecurso;
  id: number;
  titulo: string;
  excluido_em: string;
};

const CAMPOS_TITULO = [
  "titulo",
  "nome",
  "rotulo",
  "pergunta",
  "escola",
  "numero",
  "legenda",
  "etiqueta",
];

/** Filhos antes dos pais, para a exclusão definitiva não esbarrar em referências. */
const ORDEM_DA_LIMPEZA: NomeRecurso[] = [
  "fotos",
  "documentos",
  "albuns",
  "doc_categorias",
  ...NOMES_RECURSOS.filter((n) => !["fotos", "documentos", "albuns", "doc_categorias"].includes(n)),
];

function tituloDe(recurso: NomeRecurso, r: Record<string, unknown>): string {
  for (const campo of CAMPOS_TITULO) {
    const v = r[campo];
    if (typeof v === "string" && v.trim() !== "") return v;
  }
  const dados = r["dados"];
  if (typeof dados === "object" && dados !== null) {
    const nome = (dados as Record<string, unknown>)["nome"];
    if (typeof nome === "string" && nome !== "") return `Mensagem de ${nome}`;
  }
  return `Item ${r["id"]} (${recurso})`;
}

export class LixeiraService {
  constructor(
    private readonly repos: Repos,
    private readonly db: D1Database,
    private readonly relogio: Relogio,
  ) {}

  async listar(ator: Ator): Promise<ItemLixeira[]> {
    await this.limparSeForNovoDia();
    const itens: ItemLixeira[] = [];
    for (const nome of NOMES_RECURSOS) {
      if (RECURSOS[nome].perfil === "admin" && ator.perfil !== "admin") continue;
      for (const r of await this.repos[nome].listarExcluidos()) {
        itens.push({
          recurso: nome,
          id: r.id,
          titulo: tituloDe(nome, r),
          excluido_em: String(r.excluido_em),
        });
      }
    }
    return itens.sort((a, b) => b.excluido_em.localeCompare(a.excluido_em));
  }

  /** Apaga de vez o que está na lixeira há mais de 30 dias. Roda na primeira consulta do dia. */
  private async limparSeForNovoDia(): Promise<void> {
    const agora = this.relogio.agora();
    const hoje = agora.toISOString().slice(0, 10);
    if ((await lerChave(this.db, "lixeira_limpeza")) === hoje) return;
    const corte = new Date(agora.getTime() - DIAS_NA_LIXEIRA * 24 * 3600 * 1000).toISOString();
    for (const nome of ORDEM_DA_LIMPEZA) {
      try {
        await this.repos[nome].apagarDeVez(corte);
      } catch (erro) {
        // Item ainda referenciado por outro: fica para a próxima limpeza.
        if (!(erro instanceof Error && /FOREIGN KEY/i.test(erro.message))) throw erro;
      }
    }
    await gravarChave(this.db, "lixeira_limpeza", hoje, this.relogio);
  }
}
