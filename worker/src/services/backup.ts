import type { Env } from "../env";

/** Tabelas que não entram no backup: sessões e contadores se refazem sozinhos. */
const FORA_DO_BACKUP = new Set(["sessoes", "tentativas"]);
const COPIAS_GUARDADAS = 12;
const PREFIXO = "backups/";

/**
 * Grava um retrato do banco em `backups/AAAA-MM-DD.json` no R2 e guarda só as 12 cópias mais recentes.
 * O arquivo contém dados pessoais: o bucket é privado e a rota pública de mídia não entrega este prefixo.
 */
export async function exportarBanco(
  env: Pick<Env, "DB" | "MIDIA">,
  agora = new Date(),
): Promise<string> {
  const nomes = await env.DB.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations'",
  ).all<{ name: string }>();
  const tabelas: Record<string, unknown[]> = {};
  for (const { name } of nomes.results) {
    if (FORA_DO_BACKUP.has(name)) continue;
    tabelas[name] = (await env.DB.prepare(`SELECT * FROM "${name}"`).all()).results;
  }
  const chave = `${PREFIXO}${agora.toISOString().slice(0, 10)}.json`;
  await env.MIDIA.put(chave, JSON.stringify({ geradoEm: agora.toISOString(), tabelas }), {
    httpMetadata: { contentType: "application/json" },
  });

  const todas = (await env.MIDIA.list({ prefix: PREFIXO })).objects.map((o) => o.key).sort();
  const sobrando = todas.slice(0, Math.max(0, todas.length - COPIAS_GUARDADAS));
  if (sobrando.length > 0) await env.MIDIA.delete(sobrando);
  return chave;
}
