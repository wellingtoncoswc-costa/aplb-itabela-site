import type { Evento, Noticia } from "../../schemas/index";
import { dataCurta, dataDaNoticia, diaDe, mesCurto, urlMidia } from "../dados";
import { ed, type Ctx } from "../layout";
import { html, type HtmlSeguro } from "../html";

export function cartaoNoticia(ctx: Ctx, n: Noticia, i: number): HtmlSeguro {
  const capa = urlMidia(ctx.d, n.capa_midia_id);
  return html`<a class="card" href="/noticias/${n.slug}"><div class="thumb t${i % 3}"${ed(ctx, "noticias", n.id, "capa_midia_id")}>${
    capa
      ? html`<img src="${capa}" alt="" loading="lazy" />`
      : html`<span aria-hidden="true">APLB</span>`
  }</div><span class="cat"${ed(ctx, "noticias", n.id, "categoria")}>${n.categoria}</span>${
    n.status !== "publicado"
      ? html` <span class="rascunho-aviso"
          >${n.status === "rascunho" ? "Rascunho" : "Agendada"}</span
        >`
      : ""
  }<h3${ed(ctx, "noticias", n.id, "titulo")}>${n.titulo}</h3><span class="meta">${dataCurta(dataDaNoticia(n))}</span></a>`;
}

export function itemEvento(ctx: Ctx, e: Evento): HtmlSeguro {
  return html`<li><div class="date"><b>${diaDe(e.data)}</b><span>${mesCurto(e.data)}</span></div><div><h3${ed(ctx, "eventos", e.id, "titulo")}>${e.titulo}</h3><p${ed(ctx, "eventos", e.id, "local")}>${e.hora}, ${e.local}</p></div></li>`;
}

export const vazio = (texto: string): HtmlSeguro => html`<p class="empty">${texto}</p>`;
