import type { Env } from "./env";
import { CachePaginas } from "./infra/cache";
import { type Relogio, RelogioSistema } from "./infra/clock";
import { D1Repositorio } from "./infra/d1-repository";
import { R2Storage } from "./infra/r2-storage";
import type { MediaStorage } from "./infra/storage";
import { type Mailer, NullMailer, ResendMailer } from "./infra/mailer";
import {
  type VerificadorTurnstile,
  TurnstileCloudflare,
  TurnstileNaoConfigurado,
  TurnstileSempreValido,
} from "./infra/turnstile";
import { Tentativas } from "./repos/tentativas";
import { MensagemService } from "./services/mensagem-service";
import { AuthService } from "./services/auth-service";
import { Credenciais, Sessoes } from "./repos/auth";
import { NOMES_RECURSOS, RECURSOS } from "./repos/recursos";
import { SiteService, type Repos } from "./services/site-service";

/** Tudo o que uma requisição precisa, montado em um só lugar (injeção de dependências manual). */
export type Container = {
  env: Env;
  ctx: ExecutionContext;
  db: D1Database;
  clock: Relogio;
  repos: Repos;
  storage: MediaStorage;
  mailer: Mailer;
  turnstile: VerificadorTurnstile;
  tentativas: Tentativas;
  cache: CachePaginas;
  services: { site: SiteService; mensagens: MensagemService; auth: AuthService };
};

export function createContainer(
  env: Env,
  ctx: ExecutionContext,
  sobrescrever: Partial<Pick<Container, "clock" | "storage" | "mailer" | "turnstile">> = {},
): Container {
  const clock = sobrescrever.clock ?? new RelogioSistema();
  const repos = Object.fromEntries(
    NOMES_RECURSOS.map((nome) => [nome, new D1Repositorio(env.DB, RECURSOS[nome], clock)]),
  ) as unknown as Repos;
  const mailer =
    sobrescrever.mailer ??
    (env.RESEND_API_KEY
      ? new ResendMailer(env.RESEND_API_KEY, "APLB Itabela <aviso@aplbitabela.com.br>")
      : new NullMailer());
  const turnstile =
    sobrescrever.turnstile ??
    (env.TURNSTILE_SECRET
      ? new TurnstileCloudflare(env.TURNSTILE_SECRET)
      : env.AMBIENTE === "producao"
        ? new TurnstileNaoConfigurado()
        : new TurnstileSempreValido());
  const tentativas = new Tentativas(env.DB, clock);
  return {
    env,
    ctx,
    db: env.DB,
    clock,
    repos,
    storage: sobrescrever.storage ?? new R2Storage(env.MIDIA),
    mailer,
    turnstile,
    tentativas,
    cache: new CachePaginas(env.DB, clock),
    services: {
      site: new SiteService(repos, env.DB, clock),
      auth: new AuthService(new Credenciais(env.DB), new Sessoes(env.DB, clock), tentativas, clock),
      mensagens: new MensagemService(
        repos.mensagens,
        env.DB,
        tentativas,
        turnstile,
        mailer,
        clock,
        (t) => ctx.waitUntil(t),
      ),
    },
  };
}
