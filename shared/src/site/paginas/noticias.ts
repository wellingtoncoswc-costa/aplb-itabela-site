import { dataDaNoticia, dataLonga, urlMidia } from "../dados";
import { ed, lateralDoGrupo, moldura, type Ctx } from "../layout";
import { html, raw, type HtmlSeguro } from "../html";
import { cartaoNoticia, vazio } from "./componentes";
import { noticiasPara } from "./home";

export function listaNoticias(ctx: Ctx): HtmlSeguro {
  const todas = noticiasPara(ctx);
  const categorias = [...new Set(todas.map((n) => n.categoria))];
  const escolhida = ctx.query.get("categoria") ?? "";
  const lista = escolhida ? todas.filter((n) => n.categoria === escolhida) : todas;
  const corpo = html`<nav class="chips" aria-label="Categorias">
      <a class="chip ${escolhida === "" ? "on" : ""}" href="/noticias">Todas</a>${categorias.map(
        (c) =>
          html`<a
            class="chip ${c === escolhida ? "on" : ""}"
            href="${`/noticias?categoria=${encodeURIComponent(c)}`}"
            >${c}</a
          >`,
      )}
    </nav>
    ${lista.length ? html`<div class="news list">${lista.map((n, i) => cartaoNoticia(ctx, n, i))}</div>` : vazio("Nenhuma notícia nesta categoria ainda.")}`;
  return moldura(ctx, "Notícias", [["Mídia"], ["Notícias"]], corpo, lateralDoGrupo(ctx));
}

export function artigo(ctx: Ctx, slug: string): HtmlSeguro | null {
  const n = noticiasPara(ctx).find((x) => x.slug === slug);
  if (!n) return null;
  const capa = urlMidia(ctx.d, n.capa_midia_id);
  const corpo = html`<article class="article prose"><span class="cat"${ed(ctx, "noticias", n.id, "categoria")}>${n.categoria}</span> <span class="meta">&nbsp;Publicado em ${dataLonga(dataDaNoticia(n))}</span>
${n.resumo ? html`<p class="lead" ${ed(ctx, "noticias", n.id, "resumo")}>${n.resumo}</p>` : ""}
${capa ? html`<div class="thumb" ${ed(ctx, "noticias", n.id, "capa_midia_id")}><img src="${capa}" alt="" /></div>` : ""}
<div${ed(ctx, "noticias", n.id, "corpo")}>${raw(n.corpo)}</div>
<p><a class="btn ghost" href="/noticias">Voltar para notícias</a></p></article>`;
  return moldura(
    ctx,
    n.titulo,
    [["Mídia"], ["Notícias", "/noticias"], [n.titulo]],
    corpo,
    lateralDoGrupo({ ...ctx, path: "/noticias" }),
  );
}
