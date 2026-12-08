import { SCRIPT_SITE } from "@aplb/shared/site";
import type { MiddlewareHandler } from "hono";
import { LimiteExcedido } from "../erros";
import type { AppEnv } from "./tipos";

export type TipoDeResposta = "site" | "painel" | "api";

const JANELA_MS = 60_000;
export const MAX_REQUISICOES_POR_MINUTO = 300;

let hashDoScript: Promise<string> | undefined;
/** O site tem um único script embutido; a CSP o libera pelo hash, sem abrir espaço para outros. */
function hashScriptSite(): Promise<string> {
  hashDoScript ??= crypto.subtle
    .digest("SHA-256", new TextEncoder().encode(SCRIPT_SITE))
    .then((b) => btoa(String.fromCharCode(...new Uint8Array(b))));
  return hashDoScript;
}

async function csp(tipo: TipoDeResposta): Promise<string> {
  if (tipo === "api") return "default-src 'none'; frame-ancestors 'none'";
  const base = [
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
  ];
  if (tipo === "painel") {
    return [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "frame-src 'self'",
      ...base,
    ].join("; ");
  }
  return [
    "default-src 'self'",
    `script-src 'self' 'sha256-${await hashScriptSite()}' https://challenges.cloudflare.com`,
    "style-src 'self' 'unsafe-inline'",
    "frame-src https://challenges.cloudflare.com",
    ...base,
  ].join("; ");
}

const tipoDoCaminho = (caminho: string): TipoDeResposta =>
  caminho.startsWith("/api/")
    ? "api"
    : caminho === "/painel" || caminho.startsWith("/painel/")
      ? "painel"
      : "site";

/** Acrescenta os cabeçalhos de segurança a toda resposta, escolhendo a política pelo tipo de rota. */
export const aplicarCabecalhos =
  (tipo?: TipoDeResposta): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    await next();
    const t = tipo ?? tipoDoCaminho(new URL(c.req.url).pathname);
    const cabecalhos = new Headers(c.res.headers);
    cabecalhos.set("Content-Security-Policy", await csp(t));
    cabecalhos.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    cabecalhos.set("X-Content-Type-Options", "nosniff");
    cabecalhos.set("Referrer-Policy", "strict-origin-when-cross-origin");
    cabecalhos.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    if (t === "api") cabecalhos.set("Cache-Control", "no-store");
    c.res = new Response(c.res.body, {
      status: c.res.status,
      statusText: c.res.statusText,
      headers: cabecalhos,
    });
  };

/** No máximo 300 pedidos por minuto, por endereço, nas rotas da API. */
export const limitarRequisicoes: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!new URL(c.req.url).pathname.startsWith("/api/")) return next();
  const { tentativas } = c.get("container");
  const chave = `ip:${c.req.header("CF-Connecting-IP") ?? "desconhecido"}`;
  if ((await tentativas.contar("requisicao", chave, JANELA_MS)) >= MAX_REQUISICOES_POR_MINUTO) {
    throw new LimiteExcedido("Muitos pedidos em pouco tempo. Aguarde um minuto e tente de novo.");
  }
  await tentativas.registrar("requisicao", chave);
  await next();
};
