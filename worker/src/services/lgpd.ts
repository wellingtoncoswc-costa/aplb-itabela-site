import type { Env } from "../env";

const MESES_DE_RETENCAO = 12;

/**
 * O histórico guarda uma cópia da mensagem a cada alteração ou exclusão. Quando a mensagem some de vez
 * (retenção, pedido da pessoa ou fim da lixeira), as cópias precisam sumir junto.
 */
export async function apagarHistoricoOrfaoDeMensagens(env: Pick<Env, "DB">): Promise<void> {
  await env.DB.prepare(
    "DELETE FROM historico WHERE tabela = 'mensagens' AND registro_id NOT IN (SELECT id FROM mensagens)",
  ).run();
}

/** Apaga de vez as mensagens recebidas há mais de 12 meses. Devolve quantas foram apagadas. */
export async function limparMensagensAntigas(env: Pick<Env, "DB">, agora: Date): Promise<number> {
  const corte = new Date(agora);
  corte.setUTCMonth(corte.getUTCMonth() - MESES_DE_RETENCAO);
  const r = await env.DB.prepare("DELETE FROM mensagens WHERE criado_em < ?")
    .bind(corte.toISOString())
    .run();
  await apagarHistoricoOrfaoDeMensagens(env);
  return r.meta.changes ?? 0;
}

const porEmail = "lower(json_extract(dados, '$.email')) = ?";

/** Tudo o que o site guarda sobre uma pessoa, para entregar a ela quando pedir. */
export async function exportarDadosDe(env: Pick<Env, "DB">, email: string) {
  const r = await env.DB.prepare(
    `SELECT id, tipo, dados, criado_em FROM mensagens WHERE ${porEmail} ORDER BY id`,
  )
    .bind(email.trim().toLowerCase())
    .all<{ id: number; tipo: string; dados: string; criado_em: string }>();
  return {
    email: email.trim().toLowerCase(),
    mensagens: r.results.map((m) => ({ ...m, dados: JSON.parse(m.dados) as unknown })),
  };
}

/** Apaga de vez o que o site guarda sobre uma pessoa. Devolve quantas mensagens foram apagadas. */
export async function excluirDadosDe(env: Pick<Env, "DB">, email: string): Promise<number> {
  const r = await env.DB.prepare(`DELETE FROM mensagens WHERE ${porEmail}`)
    .bind(email.trim().toLowerCase())
    .run();
  await apagarHistoricoOrfaoDeMensagens(env);
  return r.meta.changes ?? 0;
}
