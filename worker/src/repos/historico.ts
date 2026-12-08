import { NaoEncontrado } from "../erros";
import type { Relogio } from "../infra/clock";

export type AcaoHistorico = "criar" | "atualizar" | "excluir" | "restaurar";

export type Versao = {
  id: number;
  tabela: string;
  registro_id: number;
  acao: AcaoHistorico;
  /** Como o item estava antes da ação (nulo ao criar). */
  dados_anteriores: Record<string, unknown> | null;
  usuario_id: number | null;
  usuario_nome: string | null;
  criado_em: string;
};

type Linha = Omit<Versao, "dados_anteriores"> & { dados_anteriores: string | null };

const deLinha = (l: Linha): Versao => ({
  ...l,
  dados_anteriores: l.dados_anteriores ? JSON.parse(l.dados_anteriores) : null,
});

const SELECT =
  "SELECT h.id, h.tabela, h.registro_id, h.acao, h.dados_anteriores, h.usuario_id, h.criado_em, u.nome AS usuario_nome " +
  "FROM historico h LEFT JOIN usuarios u ON u.id = h.usuario_id";

/** Registro de quem mudou o quê. Alimenta "versões anteriores" e o desfazer. */
export class Historico {
  constructor(
    private readonly db: D1Database,
    private readonly relogio: Relogio,
  ) {}

  async registrar(
    tabela: string,
    registroId: number,
    acao: AcaoHistorico,
    dadosAnteriores: unknown,
    usuarioId: number | null,
  ): Promise<void> {
    await this.db
      .prepare(
        "INSERT INTO historico (tabela, registro_id, dados_anteriores, usuario_id, acao, criado_em) VALUES (?, ?, ?, ?, ?, ?)",
      )
      .bind(
        tabela,
        registroId,
        dadosAnteriores == null ? null : JSON.stringify(dadosAnteriores),
        usuarioId,
        acao,
        this.relogio.agora().toISOString(),
      )
      .run();
  }

  async versoes(tabela: string, registroId: number, limite = 50): Promise<Versao[]> {
    const { results } = await this.db
      .prepare(`${SELECT} WHERE h.tabela = ? AND h.registro_id = ? ORDER BY h.id DESC LIMIT ?`)
      .bind(tabela, registroId, limite)
      .all<Linha>();
    return results.map(deLinha);
  }

  async obter(id: number): Promise<Versao> {
    const l = await this.db.prepare(`${SELECT} WHERE h.id = ?`).bind(id).first<Linha>();
    if (!l) throw new NaoEncontrado("Não encontramos esta versão.");
    return deLinha(l);
  }
}
