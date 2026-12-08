import { Hono } from "hono";
import { z } from "zod";
import { Invalido } from "../erros";
import { excluirDadosDe, exportarDadosDe } from "../services/lgpd";
import { exigirPerfil, exigirSessao } from "./middlewares";
import type { AppEnv } from "./tipos";

export const rotasLgpd = new Hono<AppEnv>();

rotasLgpd.use("/api/lgpd/*", exigirSessao, exigirPerfil("admin"));

const emailSchema = z.object({ email: z.email({ error: "Confira o e-mail digitado" }) });

rotasLgpd.get("/api/lgpd/exportar", async (c) => {
  const lido = emailSchema.safeParse({ email: c.req.query("email") ?? "" });
  if (!lido.success)
    throw new Invalido({ email: lido.error.issues[0]?.message ?? "Confira o e-mail" });
  return c.json(await exportarDadosDe(c.env, lido.data.email));
});

rotasLgpd.post("/api/lgpd/excluir", async (c) => {
  const lido = emailSchema.safeParse(await c.req.json().catch(() => null));
  if (!lido.success)
    throw new Invalido({ email: lido.error.issues[0]?.message ?? "Confira o e-mail" });
  return c.json({ apagadas: await excluirDadosDe(c.env, lido.data.email) });
});
