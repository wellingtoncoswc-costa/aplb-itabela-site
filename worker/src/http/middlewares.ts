import type { Context, MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { ErroApp, MSG_PERFIL, NaoAutorizado, Proibido } from "../erros";
import type { Env } from "../env";
import type { Container } from "../container";
import type { Perfil } from "../repos/auth";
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
        {
          erro: erro.message,
          ...(erro.campos ? { campos: erro.campos } : {}),
          ...(erro.codigo ? { codigo: erro.codigo } : {}),
        },
        status,
      );
    return c.html(paginaDeErro("Não foi possível abrir esta página", erro.message), status);
  }
  console.error("Erro inesperado", erro);
  const mensagem = "Algo deu errado do nosso lado. Tente de novo em instantes.";
  if (ehApi) return c.json({ erro: mensagem }, 500);
  return c.html(paginaDeErro("Algo deu errado", mensagem), 500);
}

export const COOKIE_SESSAO = "sessao";

/** Cria o container de cada requisição (injeção de dependências por requisição). */
export const injetarContainer =
  (fabrica: (env: Env, ctx: ExecutionContext) => Container): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    c.set("container", fabrica(c.env, c.executionCtx as unknown as ExecutionContext));
    await next();
  };

const METODOS_DE_ESCRITA = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** Escritas só são aceitas com o cabeçalho que o painel envia (formulários de outros sites não conseguem). */
export const exigirCsrf: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (METODOS_DE_ESCRITA.has(c.req.method) && c.req.header("X-Requested-With") !== "painel") {
    throw new Proibido("Pedido recusado por segurança. Recarregue o painel e tente de novo.");
  }
  await next();
};

export const exigirSessao: MiddlewareHandler<AppEnv> = async (c, next) => {
  const usuario = await c
    .get("container")
    .services.auth.usuarioDoToken(getCookie(c, COOKIE_SESSAO) ?? "");
  if (!usuario) throw new NaoAutorizado();
  c.set("usuario", usuario);
  await next();
};

export const exigirPerfil =
  (perfil: Perfil): MiddlewareHandler<AppEnv> =>
  async (c, next) => {
    if (perfil === "admin" && c.get("usuario").perfil !== "admin") {
      throw new Proibido(MSG_PERFIL);
    }
    await next();
  };
