import { Conflito, Invalido, NaoEncontrado } from "../erros";
import type { Relogio } from "./clock";
import { coluna, colunasPresentes, deLinha, listaColunas, paraBanco, tabela } from "./mapeamento";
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

export class D1Repositorio implements Repositorio {
  constructor(
    private readonly db: D1Database,
    private readonly def: DefRecurso,
    private readonly relogio: Relogio,
  ) {}

  async listar(opcoes: OpcoesListar = {}): Promise<Registro[]> {
    const ordem = opcoes.ordem ?? (this.def.ordenavel ? "ordem" : "data");
    const ordenarPor =
      ordem === "ordem" && this.def.ordenavel
        ? `${coluna("ordem")}, id`
        : `${coluna("criado_em")} DESC, id DESC`;
    const filtro = opcoes.incluirExcluidos ? "" : "WHERE excluido_em IS NULL";
    const { results } = await this.db
      .prepare(
        `SELECT ${listaColunas(this.def)} FROM ${tabela(this.def)} ${filtro} ORDER BY ${ordenarPor}`,
      )
      .all<Record<string, unknown>>();
    return results.map((l) => deLinha(this.def, l));
  }

  async obter(id: number): Promise<Registro> {
    const linha = await this.db
      .prepare(`SELECT ${listaColunas(this.def)} FROM ${tabela(this.def)} WHERE id = ?`)
      .bind(id)
      .first<Record<string, unknown>>();
    if (!linha) throw new NaoEncontrado();
    return deLinha(this.def, linha);
  }

  async criar(entrada: Entrada): Promise<Registro> {
    const dados: Entrada = { ...entrada };
    if (this.def.ordenavel && !("ordem" in dados)) dados["ordem"] = await this.proximaOrdem();
    const colunas = colunasPresentes(this.def, dados);
    const agora = this.relogio.agora().toISOString();
    const nomes = [...colunas.map(coluna), coluna("criado_em"), coluna("atualizado_em")];
    const valores = [...colunas.map((c) => paraBanco(this.def, c, dados[c])), agora, agora];
    const resultado = await this.executar(
      this.db
        .prepare(
          `INSERT INTO ${tabela(this.def)} (${nomes.join(", ")}) VALUES (${nomes.map(() => "?").join(", ")})`,
        )
        .bind(...valores)
        .run(),
    );
    return this.obter(Number(resultado.meta.last_row_id));
  }

  async atualizar(id: number, entrada: Partial<Entrada>, esperado: string): Promise<Registro> {
    const colunas = colunasPresentes(this.def, entrada);
    const nova = proximaVersao(this.relogio.agora(), esperado);
    const sets = [...colunas.map((c) => `${coluna(c)} = ?`), `${coluna("atualizado_em")} = ?`];
    const valores = [...colunas.map((c) => paraBanco(this.def, c, entrada[c])), nova, id, esperado];
    const resultado = await this.executar(
      this.db
        .prepare(
          `UPDATE ${tabela(this.def)} SET ${sets.join(", ")} WHERE id = ? AND atualizado_em = ?`,
        )
        .bind(...valores)
        .run(),
    );
    if (resultado.meta.changes === 0) {
      await this.obter(id); // lança NaoEncontrado se o id não existe
      throw new Conflito(MSG_CONFLITO_VERSAO, "versao_desatualizada");
    }
    return this.obter(id);
  }

  async excluir(id: number): Promise<void> {
    await this.marcarExclusao(id, this.relogio.agora().toISOString());
  }

  async restaurar(id: number): Promise<void> {
    await this.marcarExclusao(id, null);
  }

  async reordenar(ids: number[]): Promise<void> {
    if (!this.def.ordenavel) throw new Invalido({ ordem: "Este tipo de item não tem ordem." });
    const comando = this.db.prepare(
      `UPDATE ${tabela(this.def)} SET ${coluna("ordem")} = ? WHERE id = ?`,
    );
    await this.db.batch(ids.map((id, i) => comando.bind(i + 1, id)));
  }

  async contarOnde(campo: string, valor: unknown): Promise<number> {
    if (!this.def.colunas.includes(campo)) throw new Invalido({ campo: "Campo desconhecido." });
    const linha = await this.db
      .prepare(
        `SELECT COUNT(*) AS n FROM ${tabela(this.def)} WHERE ${coluna(campo)} = ? AND excluido_em IS NULL`,
      )
      .bind(paraBanco(this.def, campo, valor))
      .first<{ n: number }>();
    return linha?.n ?? 0;
  }

  async listarExcluidos(): Promise<Registro[]> {
    const { results } = await this.db
      .prepare(
        `SELECT ${listaColunas(this.def)} FROM ${tabela(this.def)} WHERE excluido_em IS NOT NULL ORDER BY excluido_em DESC, id DESC`,
      )
      .all<Record<string, unknown>>();
    return results.map((l) => deLinha(this.def, l));
  }

  async apagarDeVez(corte: string): Promise<number> {
    const r = await this.db
      .prepare(`DELETE FROM ${tabela(this.def)} WHERE excluido_em IS NOT NULL AND excluido_em < ?`)
      .bind(corte)
      .run();
    return r.meta.changes;
  }

  private async marcarExclusao(id: number, quando: string | null): Promise<void> {
    const r = await this.db
      .prepare(`UPDATE ${tabela(this.def)} SET excluido_em = ? WHERE id = ?`)
      .bind(quando, id)
      .run();
    if (r.meta.changes === 0) throw new NaoEncontrado();
  }

  private async proximaOrdem(): Promise<number> {
    const linha = await this.db
      .prepare(`SELECT COALESCE(MAX(${coluna("ordem")}), 0) + 1 AS n FROM ${tabela(this.def)}`)
      .first<{ n: number }>();
    return linha?.n ?? 1;
  }

  private async executar<R>(promessa: Promise<R>): Promise<R> {
    try {
      return await promessa;
    } catch (erro) {
      if (erro instanceof Error && /UNIQUE constraint/i.test(erro.message)) {
        throw new Conflito(MSG_CONFLITO_UNICO);
      }
      throw erro;
    }
  }
}
