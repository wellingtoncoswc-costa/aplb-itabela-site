import { type Config, configSchema } from "@aplb/shared/schemas";
import type { Relogio } from "../infra/clock";

/** Pares chave/valor guardados na tabela `config` (configurações do site e controles internos). */
export async function lerChave(db: D1Database, chave: string): Promise<string | null> {
  const linha = await db
    .prepare("SELECT valor FROM config WHERE chave = ?")
    .bind(chave)
    .first<{ valor: string }>();
  return linha?.valor ?? null;
}

export async function gravarChave(
  db: D1Database,
  chave: string,
  valor: string,
  relogio: Relogio,
): Promise<void> {
  await db
    .prepare(
      "INSERT INTO config (chave, valor, atualizado_em) VALUES (?, ?, ?) " +
        "ON CONFLICT (chave) DO UPDATE SET valor = excluded.valor, atualizado_em = excluded.atualizado_em",
    )
    .bind(chave, valor, relogio.agora().toISOString())
    .run();
}

export async function lerConfigSite(db: D1Database): Promise<Config> {
  const texto = await lerChave(db, "site");
  return configSchema.parse(texto ? JSON.parse(texto) : {});
}
