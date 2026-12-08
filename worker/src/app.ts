import { Hono } from "hono";
import { createContainer, type Container } from "./container";
import type { Env } from "./env";
import { rotasAuth } from "./http/auth";
import { rotasLgpd } from "./http/lgpd";
import { aplicarCabecalhos, limitarRequisicoes } from "./http/seguranca";
import { exigirCsrf, injetarContainer, redirecionarWww, tratarErro } from "./http/middlewares";
import { rotasMidias } from "./http/midias";
import { rotasPainel } from "./http/painel";
import { rotasPainelSpa } from "./http/painel-spa";
import { rotasPrevia } from "./http/previa";
import { rotasPublicas } from "./http/publico";
import { rotasRecursos } from "./http/recursos";
import { rotasSite } from "./http/site";
import type { AppEnv } from "./http/tipos";

export type FabricaContainer = (env: Env, ctx: ExecutionContext) => Container;

/** Monta a aplicação. A fábrica de container é injetável para que os testes troquem relógio e armazenamento. */
export function criarApp(fabrica: FabricaContainer = createContainer): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use("*", redirecionarWww);
  app.use("*", aplicarCabecalhos());
  app.use("*", injetarContainer(fabrica));
  app.use("/api/*", limitarRequisicoes);
  // O formulário público não tem sessão, então fica fora da checagem do painel.
  app.use("/api/*", (c, next) =>
    c.req.path.startsWith("/api/publico/") ? next() : exigirCsrf(c, next),
  );
  app.route("/", rotasPublicas);
  app.route("/", rotasAuth);
  app.route("/", rotasRecursos);
  app.route("/", rotasLgpd);
  app.route("/", rotasMidias);
  app.route("/", rotasPainel);
  app.route("/", rotasPainelSpa);
  app.route("/", rotasPrevia);
  app.route("/", rotasSite);
  app.onError(tratarErro);
  return app;
}
