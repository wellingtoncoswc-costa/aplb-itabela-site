import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import { Invalido } from "../erros";
import { VALIDADE_SESSAO_S } from "../services/auth-service";
import { COOKIE_SESSAO, exigirSessao } from "./middlewares";
import type { AppEnv } from "./tipos";

const loginSchema = z.object({
  email: z.string().trim().min(1).max(160),
  senha: z.string().min(1).max(200),
});

export const rotasAuth = new Hono<AppEnv>();

rotasAuth.post("/api/auth/entrar", async (c) => {
  const lido = loginSchema.safeParse(await c.req.json().catch(() => null));
  if (!lido.success)
    throw new Invalido({ email: "Digite seu e-mail e sua senha" }, "Digite seu e-mail e sua senha");
  const ip = c.req.header("CF-Connecting-IP") ?? "desconhecido";
  const { token, usuario } = await c
    .get("container")
    .services.auth.entrar(lido.data.email, lido.data.senha, ip);
  setCookie(c, COOKIE_SESSAO, token, {
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
    path: "/",
    maxAge: VALIDADE_SESSAO_S,
  });
  return c.json(usuario);
});

rotasAuth.post("/api/auth/sair", async (c) => {
  await c.get("container").services.auth.sair(getCookie(c, COOKIE_SESSAO) ?? "");
  deleteCookie(c, COOKIE_SESSAO, { path: "/", secure: true });
  return c.json({ ok: true });
});

rotasAuth.get("/api/auth/eu", exigirSessao, (c) => c.json(c.get("usuario")));
