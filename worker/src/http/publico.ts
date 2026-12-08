import { Hono } from "hono";
import { ErroApp } from "../erros";
import type { AppEnv } from "./tipos";

export const rotasPublicas = new Hono<AppEnv>();

const TAMANHO_MAXIMO = 20_000;

rotasPublicas.post("/api/publico/mensagens", async (c) => {
  const texto = await c.req.text();
  let corpo: unknown;
  try {
    if (texto.length > TAMANHO_MAXIMO) throw new Error("grande demais");
    corpo = JSON.parse(texto);
  } catch {
    throw new ErroApp(400, "Não entendemos o envio. Recarregue a página e tente de novo.");
  }
  const ip = c.req.header("CF-Connecting-IP") ?? "desconhecido";
  await c.get("container").services.mensagens.receber(corpo, ip);
  return c.json({ ok: true }, 201);
});
