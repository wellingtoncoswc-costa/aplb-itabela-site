import { renderRota } from "@aplb/shared/site";
import { Hono } from "hono";
import type { AppEnv } from "./tipos";

export const rotasSite = new Hono<AppEnv>();

// Só arquivos enviados pelo painel (aaaa/mm/código.ext). O bucket também guarda backups, que nunca saem por aqui.
const CHAVE_VALIDA = /^\d{4}\/\d{2}\/[A-Za-z0-9_-]+\.[a-z0-9]+$/;

rotasSite.get("/midia/*", async (c) => {
  const nao = () => new Response("Arquivo não encontrado.", { status: 404 });
  let chave: string;
  try {
    chave = decodeURIComponent(c.req.path.slice("/midia/".length));
  } catch {
    return nao();
  }
  if (
    !CHAVE_VALIDA.test(chave) ||
    chave.split("/").some((p) => p === "" || p === "." || p === "..")
  )
    return nao();

  const arquivo = await c.get("container").storage.obter(chave);
  if (!arquivo) return nao();
  return new Response(arquivo.corpo, {
    headers: {
      "Content-Type": arquivo.tipo,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
});

rotasSite.get("/assets/*", (c) => c.env.ASSETS.fetch(c.req.raw));

rotasSite.get("*", async (c) => {
  const container = c.get("container");
  const url = new URL(c.req.url);
  const guardavel = !url.pathname.startsWith("/busca");

  if (guardavel) {
    const guardada = await container.cache.obter(url);
    if (guardada) return guardada;
  }

  const dados = await container.services.site.carregarDados();
  const { status, html } = renderRota(url.pathname, url.searchParams, dados, {
    agora: container.clock.agora(),
    modo: "publico",
    ...(c.env.TURNSTILE_SITE_KEY ? { turnstileSiteKey: c.env.TURNSTILE_SITE_KEY } : {}),
  });
  const resposta = new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": status === 200 ? "public, max-age=60" : "no-cache",
    },
  });
  if (status === 200 && guardavel) await container.cache.guardar(url, resposta.clone());
  return resposta;
});
