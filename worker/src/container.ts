import type { Env } from "./env";
import { CachePaginas } from "./infra/cache";
import { type Relogio, RelogioSistema } from "./infra/clock";
import { D1Repositorio } from "./infra/d1-repository";
import { R2Storage } from "./infra/r2-storage";
import type { MediaStorage } from "./infra/storage";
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
  cache: CachePaginas;
  services: { site: SiteService };
};

export function createContainer(
  env: Env,
  ctx: ExecutionContext,
  sobrescrever: Partial<Pick<Container, "clock" | "storage">> = {},
): Container {
  const clock = sobrescrever.clock ?? new RelogioSistema();
  const repos = Object.fromEntries(
    NOMES_RECURSOS.map((nome) => [nome, new D1Repositorio(env.DB, RECURSOS[nome], clock)]),
  ) as unknown as Repos;
  return {
    env,
    ctx,
    db: env.DB,
    clock,
    repos,
    storage: sobrescrever.storage ?? new R2Storage(env.MIDIA),
    cache: new CachePaginas(env.DB, clock),
    services: { site: new SiteService(repos, env.DB, clock) },
  };
}
