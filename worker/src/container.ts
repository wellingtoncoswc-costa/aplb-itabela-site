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
import { Acessos } from "./repos/acessos";
import { Tentativas } from "./repos/tentativas";
import { MensagemService } from "./services/mensagem-service";
import { AuthService } from "./services/auth-service";
import { Credenciais, Sessoes } from "./repos/auth";
import { Historico } from "./repos/historico";
import { type ConteudoService, criarServicosConteudo } from "./services/conteudo-service";
import { LixeiraService } from "./services/lixeira-service";
import { MidiaService } from "./services/midia-service";
import { PainelService } from "./services/painel-service";
import { NOMES_RECURSOS, type NomeRecurso, RECURSOS } from "./repos/recursos";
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
  historico: Historico;
  services: {
    site: SiteService;
    mensagens: MensagemService;
    auth: AuthService;
    conteudo: Record<NomeRecurso, ConteudoService>;
    lixeira: LixeiraService;
    painel: PainelService;
    midias: MidiaService;
  };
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
  const storage = sobrescrever.storage ?? new R2Storage(env.MIDIA);
  const cache = new CachePaginas(env.DB, clock);
  const historico = new Historico(env.DB, clock);
  const credenciais = new Credenciais(env.DB);
  return {
    env,
    ctx,
    db: env.DB,
    clock,
    repos,
    storage,
    mailer,
    turnstile,
    tentativas,
    cache,
    historico,
    services: {
      site: new SiteService(repos, env.DB, clock),
      auth: new AuthService(credenciais, new Sessoes(env.DB, clock), tentativas, clock),
      conteudo: criarServicosConteudo({
        repos,
        clock,
        historico,
        cache,
        credenciais,
        acessos: new Acessos(env.DB, clock),
      }),
      lixeira: new LixeiraService(repos, env.DB, clock),
      painel: new PainelService(repos, env.DB, clock, cache),
      midias: new MidiaService(env.DB, storage, clock, cache),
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
