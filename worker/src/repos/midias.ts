import type { Midia } from "@aplb/shared/schemas";

const COLUNAS = "id, chave_r2, tipo, nome_original, tamanho, largura, altura, criado_em";

/** Arquivos enviados, os mais novos primeiro. */
export async function listarMidias(db: D1Database, tipo?: Midia["tipo"]): Promise<Midia[]> {
  const filtro = tipo ? "AND tipo = ?" : "";
  const consulta = db.prepare(
    `SELECT ${COLUNAS} FROM midias WHERE excluido_em IS NULL ${filtro} ORDER BY id DESC`,
  );
  const { results } = await (tipo ? consulta.bind(tipo) : consulta).all<Midia>();
  return results;
}

export async function obterMidiaPorChave(db: D1Database, chave: string): Promise<Midia | null> {
  return db
    .prepare(`SELECT ${COLUNAS} FROM midias WHERE chave_r2 = ? AND excluido_em IS NULL`)
    .bind(chave)
    .first<Midia>();
}

export async function obterMidia(db: D1Database, id: number): Promise<Midia | null> {
  return db
    .prepare(`SELECT ${COLUNAS} FROM midias WHERE id = ? AND excluido_em IS NULL`)
    .bind(id)
    .first<Midia>();
}

/** Em quantos itens (inclusive na lixeira) o arquivo aparece: capas, anexos e fotos dentro de textos. */
export async function contarUsos(db: D1Database, id: number, chave: string): Promise<number> {
  const marca = `/midia/${chave}`;
  const linha = await db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM noticias WHERE capa_midia_id = ?1 OR instr(corpo, ?2) > 0) +
        (SELECT COUNT(*) FROM paginas WHERE instr(corpo, ?2) > 0) +
        (SELECT COUNT(*) FROM faq WHERE instr(resposta, ?2) > 0) +
        (SELECT COUNT(*) FROM documentos WHERE midia_id = ?1) +
        (SELECT COUNT(*) FROM albuns WHERE capa_midia_id = ?1) +
        (SELECT COUNT(*) FROM fotos WHERE midia_id = ?1) +
        (SELECT COUNT(*) FROM diretoria WHERE foto_midia_id = ?1) AS n`,
    )
    .bind(id, marca)
    .first<{ n: number }>();
  return linha?.n ?? 0;
}
