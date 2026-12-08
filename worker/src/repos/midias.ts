import type { Midia } from "@aplb/shared/schemas";

export async function listarMidias(db: D1Database): Promise<Midia[]> {
  const { results } = await db
    .prepare(
      "SELECT id, chave_r2, tipo, nome_original, tamanho, largura, altura, criado_em FROM midias WHERE excluido_em IS NULL",
    )
    .all<Midia>();
  return results;
}
