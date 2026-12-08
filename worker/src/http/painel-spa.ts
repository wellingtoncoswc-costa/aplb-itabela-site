import { Hono } from "hono";
import type { AppEnv } from "./tipos";

export const rotasPainelSpa = new Hono<AppEnv>();

/**
 * O painel é um aplicativo de página única: qualquer endereço sob /painel sem arquivo correspondente
 * recebe a página inicial dele, e o roteador do navegador decide o que mostrar.
 */
rotasPainelSpa.get("/painel/*", async (c) => {
  const url = new URL(c.req.url);
  const arquivo = await c.env.ASSETS.fetch(c.req.raw);
  if (arquivo.status !== 404) return comCache(arquivo, url.pathname);

  // Endereço com extensão (.js, .css, .png) é arquivo que sumiu: responder com a página do painel esconderia o erro.
  const ultimo = url.pathname.split("/").pop() ?? "";
  if (ultimo.includes(".")) return arquivo;

  const pagina = await c.env.ASSETS.fetch(new Request(new URL("/painel/", url)));
  return comCache(pagina, "/painel/");
});

rotasPainelSpa.get("/painel", (c) => c.redirect("/painel/", 301));

/** Arquivos em /painel/assets/ têm o hash do conteúdo no nome, então nunca mudam; o resto é sempre revalidado. */
function comCache(resposta: Response, caminho: string): Response {
  if (resposta.status !== 200) return resposta;
  const nova = new Response(resposta.body, resposta);
  nova.headers.set(
    "Cache-Control",
    caminho.startsWith("/painel/assets/") ? "public, max-age=31536000, immutable" : "no-cache",
  );
  return nova;
}
