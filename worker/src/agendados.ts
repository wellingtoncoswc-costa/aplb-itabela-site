import type { Env } from "./env";
import { RelogioSistema } from "./infra/clock";
import { Tentativas } from "./repos/tentativas";
import { Sessoes } from "./repos/auth";
import { exportarBanco } from "./services/backup";
import { apagarHistoricoOrfaoDeMensagens, limparMensagensAntigas } from "./services/lgpd";

export const CRON_DIARIO = "0 6 * * *";
export const CRON_SEMANAL = "0 7 * * 1";

/** Tarefas automáticas: limpeza diária de dados vencidos e backup semanal. */
export async function agendados(
  evento: { cron: string; scheduledTime: number },
  env: Env,
): Promise<void> {
  const agora = new Date(evento.scheduledTime);
  if (evento.cron === CRON_SEMANAL) {
    await exportarBanco(env, agora);
    return;
  }
  const clock = new RelogioSistema();
  await limparMensagensAntigas(env, agora);
  await apagarHistoricoOrfaoDeMensagens(env); // mensagens que saíram da lixeira (30 dias)
  await new Tentativas(env.DB, clock).purgarAntigas(24 * 3600 * 1000);
  await new Sessoes(env.DB, clock).purgarExpiradas();
}
