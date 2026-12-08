import type { Context, MiddlewareHandler } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ErroApp } from "../erros";
import type { AppEnv } from "./tipos";

/** www.aplbitabela.com.br leva para aplbitabela.com.br, mantendo caminho e filtros. */
export const redirecionarWww: MiddlewareHandler<AppEnv> = async (c, next) => {
  const url = new URL(c.req.url);
  if (url.hostname.startsWith("www.")) {
    url.hostname = url.hostname.slice(4);
    return c.redirect(url.toString(), 301);
  }
  await next();
};

const paginaDeErro = (titulo: string, mensagem: string) =>
  `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${titulo}</title></head>` +
  `<body style="font-family:system-ui,sans-serif;max-width:36rem;margin:15vh auto;padding:0 1.5rem"><h1>${titulo}</h1><p>${mensagem}</p><p><a href="/">Voltar para o início</a></p></body></html>`;

/** Erros previstos viram mensagem clara; os imprevistos são registrados e a pessoa vê um aviso genérico. */
export function tratarErro(erro: Error, c: Context<AppEnv>): Response {
  const ehApi = new URL(c.req.url).pathname.startsWith("/api/");
  if (erro instanceof ErroApp) {
    const status = erro.status as ContentfulStatusCode;
    if (ehApi)
      return c.json(
        { erro: erro.message, ...(erro.campos ? { campos: erro.campos } : {}) },
        status,
      );
    return c.html(paginaDeErro("Não foi possível abrir esta página", erro.message), status);
  }
  console.error("Erro inesperado", erro);
  const mensagem = "Algo deu errado do nosso lado. Tente de novo em instantes.";
  if (ehApi) return c.json({ erro: mensagem }, 500);
  return c.html(paginaDeErro("Algo deu errado", mensagem), 500);
}
