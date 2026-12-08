import { dataCurta, diaDe, mesCurto, urlMidia } from "../dados";
import { ed, exibiveis, lateralDoGrupo, moldura, type Ctx } from "../layout";
import { html, type HtmlSeguro } from "../html";
import { itemEvento, vazio } from "./componentes";
import { proximosEventos } from "./home";

export function agenda(ctx: Ctx): HtmlSeguro {
  const proximos = proximosEventos(ctx);
  const hoje = ctx.agora.toISOString().slice(0, 10);
  const passados = exibiveis(ctx, ctx.d.eventos)
    .filter((e) => e.data < hoje)
    .sort((a, b) => (a.data < b.data ? 1 : -1));
  const corpo = html`${
    proximos.length
      ? html`<ul class="events">
          ${proximos.map((e) => itemEvento(ctx, e))}
        </ul>`
      : vazio("Nenhum evento marcado por enquanto.")
  }${
    passados.length
      ? html`<div class="sec-head" style="margin-top:34px"><h2>Eventos anteriores</h2></div>
          <ul class="events">
            ${passados.map(
              (e) =>
                html`<li>
                  <div class="date"><b>${diaDe(e.data)}</b><span>${mesCurto(e.data)}</span></div>
                  <div>
                    <h3>${e.titulo}</h3>
                    <p>${e.local}</p>
                  </div>
                </li>`,
            )}
          </ul>`
      : ""
  }`;
  return moldura(ctx, "Agenda de eventos", [["Mídia"], ["Agenda"]], corpo, lateralDoGrupo(ctx));
}

export function galeria(ctx: Ctx): HtmlSeguro {
  const albuns = ctx.d.albuns
    .filter((a) => !a.excluido_em)
    .sort((a, b) => (a.data < b.data ? 1 : -1));
  const corpo = albuns.length
    ? html`<div class="albums">
        ${albuns.map((a, i) => {
          const capa = urlMidia(ctx.d, a.capa_midia_id);
          const total = ctx.d.fotos.filter((f) => f.album_id === a.id && !f.excluido_em).length;
          return html`<a class="card album" href="${`/galeria/${a.slug}`}"><div class="thumb t${i % 3}"${ed(ctx, "albuns", a.id, "capa_midia_id")}>${
            capa
              ? html`<img src="${capa}" alt="" loading="lazy" />`
              : html`<span aria-hidden="true">${total} fotos</span>`
          }</div><h3${ed(ctx, "albuns", a.id, "titulo")}>${a.titulo}</h3><span class="meta">${dataCurta(a.data)}</span></a>`;
        })}
      </div>`
    : vazio("Nenhum álbum publicado ainda.");
  return moldura(ctx, "Galeria de fotos", [["Mídia"], ["Galeria"]], corpo, lateralDoGrupo(ctx));
}

export function album(ctx: Ctx, slug: string): HtmlSeguro | null {
  const a = ctx.d.albuns.find((x) => x.slug === slug && !x.excluido_em);
  if (!a) return null;
  const fotos = ctx.d.fotos
    .filter((f) => f.album_id === a.id && !f.excluido_em)
    .sort((x, y) => x.ordem - y.ordem || x.id - y.id);
  const corpo = fotos.length
    ? html`<p class="meta">${dataCurta(a.data)}</p>
        <div class="fotos">
          ${fotos.map((f) => {
            const url = urlMidia(ctx.d, f.midia_id);
            return html`<figure${ed(ctx, "fotos", f.id, "legenda")}>${url ? html`<img src="${url}" alt="${f.legenda}" loading="lazy" />` : ""}${f.legenda ? html`<figcaption>${f.legenda}</figcaption>` : ""}</figure>`;
          })}
        </div>`
    : vazio("Este álbum ainda não tem fotos.");
  return moldura(
    ctx,
    a.titulo,
    [["Mídia"], ["Galeria", "/galeria"], [a.titulo]],
    corpo,
    lateralDoGrupo({ ...ctx, path: "/galeria" }),
  );
}
