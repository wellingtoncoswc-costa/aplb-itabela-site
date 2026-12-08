import { criarApp } from "./app";
import type { Env } from "./env";

const app = criarApp();

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Env>;
