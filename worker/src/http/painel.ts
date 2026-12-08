import { Hono } from "hono";
import { exigirPerfil, exigirSessao } from "./middlewares";
import type { AppEnv } from "./tipos";

export const rotasPainel = new Hono<AppEnv>();

rotasPainel.get("/api/painel/resumo", exigirSessao, async (c) =>
  c.json(await c.get("container").services.painel.resumo()),
);

rotasPainel.get("/api/config", exigirSessao, exigirPerfil("admin"), async (c) =>
  c.json(await c.get("container").services.painel.lerConfig()),
);

rotasPainel.put("/api/config", exigirSessao, exigirPerfil("admin"), async (c) =>
  c.json(
    await c.get("container").services.painel.gravarConfig(await c.req.json().catch(() => null)),
  ),
);

rotasPainel.post("/api/semente", exigirSessao, exigirPerfil("admin"), async (c) => {
  await c.get("container").services.painel.carregarSemente();
  return c.json({ ok: true }, 201);
});
