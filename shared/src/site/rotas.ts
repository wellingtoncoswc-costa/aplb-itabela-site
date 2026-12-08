import type { HtmlSeguro } from "./html";
import { documentoHtml, type Ctx } from "./layout";
import type { OpcoesRender, SiteData } from "./dados";
import { busca, naoEncontrada } from "./paginas/busca";
import { documentosDaCategoria } from "./paginas/documentos";
import { contato, filieSe } from "./paginas/formularios";
import { home } from "./paginas/home";
import { diretoria, duvidas, estrutura, mapaDoSite, paginaLivre } from "./paginas/institucional";
import { agenda, album, galeria } from "./paginas/midia";
import { artigo, listaNoticias } from "./paginas/noticias";

export type { OpcoesRender, SiteData } from "./dados";
export { visiveis } from "./dados";
export { SCRIPT_SITE } from "./layout";

export type Resposta = { status: 200 | 404; html: string };

function decodificar(parte: string): string {
  try {
    return decodeURIComponent(parte);
  } catch {
    return parte;
  }
}

type Resolvida = [HtmlSeguro | null, string | null];

function resolver(ctx: Ctx, partes: string[]): Resolvida {
  const [raiz, segundo] = partes;
  const n = partes.length;
  if (n === 0) return [home(ctx), null];
  if (n === 1) {
    switch (raiz) {
      case "noticias":
        return [listaNoticias(ctx), "Notícias"];
      case "agenda":
        return [agenda(ctx), "Agenda de eventos"];
      case "galeria":
        return [galeria(ctx), "Galeria de fotos"];
      case "diretoria":
        return [diretoria(ctx), "Diretoria"];
      case "estrutura":
        return [estrutura(ctx), "Estrutura"];
      case "privacidade":
        return [paginaLivre(ctx, "privacidade"), null];
      case "filie-se":
        return [filieSe(ctx), "Filie-se"];
      case "contato":
        return [contato(ctx), "Contato"];
      case "duvidas":
        return [duvidas(ctx), "Dúvidas frequentes"];
      case "mapa-do-site":
        return [mapaDoSite(ctx), "Mapa do site"];
      case "busca":
        return [busca(ctx), "Busca"];
    }
    return [null, null];
  }
  if (n === 2 && segundo) {
    switch (raiz) {
      case "noticias":
        return [artigo(ctx, segundo), null];
      case "galeria":
        return [album(ctx, segundo), null];
      case "institucional":
        return [paginaLivre(ctx, segundo), null];
      case "documentos":
        return [documentosDaCategoria(ctx, segundo), null];
    }
  }
  return [null, null];
}

/** Ponto único de entrada do site: o Worker e a prévia do painel chamam esta função. */
export function renderRota(
  path: string,
  query: URLSearchParams,
  data: SiteData,
  opts: OpcoesRender,
): Resposta {
  const caminho = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const ctx: Ctx = { ...opts, d: data, path: caminho, query };
  const partes = caminho.split("/").filter(Boolean).map(decodificar);
  const [pagina, titulo] = resolver(ctx, partes);

  if (!pagina) {
    return { status: 404, html: documentoHtml(ctx, "Página não encontrada", naoEncontrada(ctx)) };
  }
  return { status: 200, html: documentoHtml(ctx, titulo ?? tituloDe(pagina), pagina) };
}

/** Usa o <h1> da página como título da aba quando a rota não definiu um. */
function tituloDe(pagina: HtmlSeguro): string | null {
  const m = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(pagina.valor);
  return m?.[1] ? m[1].replace(/<[^>]+>/g, "") : null;
}
