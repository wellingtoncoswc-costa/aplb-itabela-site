import { Hono } from "hono";
import { createContainer, type Container } from "./container";
import type { Env } from "./env";
import { redirecionarWww, tratarErro } from "./http/middlewares";
import { rotasPublicas } from "./http/publico";
import { rotasSite } from "./http/site";
import type { AppEnv } from "./http/tipos";

export type FabricaContainer = (env: Env, ctx: ExecutionContext) => Container;

/** Monta a aplicação. A fábrica de container é injetável para que os testes troquem relógio e armazenamento. */
export function criarApp(fabrica: FabricaContainer = createContainer): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use("*", redirecionarWww);
  app.use("*", async (c, next) => {
    c.set("container", fabrica(c.env, c.executionCtx as unknown as ExecutionContext));
    await next();
  });
  app.route("/", rotasPublicas);
  app.route("/", rotasSite);
  app.onError(tratarErro);
  return app;
}
