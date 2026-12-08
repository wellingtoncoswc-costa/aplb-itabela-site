import { criarApp } from "./app";
import { agendados } from "./agendados";
import type { Env } from "./env";

const app = criarApp();

export default {
  fetch: app.fetch,
  scheduled: (evento, env, ctx) => {
    ctx.waitUntil(agendados(evento, env));
  },
} satisfies ExportedHandler<Env>;
