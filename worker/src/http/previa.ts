import { Hono } from "hono";
import { exigirSessao } from "./middlewares";
import type { AppEnv } from "./tipos";

export const rotasPrevia = new Hono<AppEnv>();

/** Tudo o que o site mostra, incluindo rascunhos: a prévia do painel desenha as páginas a partir disto. */
rotasPrevia.get("/api/previa/dados", exigirSessao, async (c) =>
  c.json(await c.get("container").services.site.carregarDados({ incluirRascunhos: true })),
);
