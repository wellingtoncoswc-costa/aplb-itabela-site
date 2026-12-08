import { ativos, linkSeguro, porOrdem } from "../dados";
import { dataDaNoticia, visiveis } from "../dados";
import { ed, exibiveis, icone, type Ctx } from "../layout";
import { html, type HtmlSeguro } from "../html";
import { cartaoNoticia, itemEvento } from "./componentes";

const ESTILO_SLIDE = { grafite: "", vermelho: "red", claro: "paper" } as const;
const BOTAO_SLIDE = { grafite: "sun", vermelho: "sun", claro: "" } as const;

export function noticiasPara(ctx: Ctx) {
  if (ctx.modo === "publico") return visiveis(ctx.d.noticias, ctx.agora);
  return ativos(ctx.d.noticias).sort((a, b) => (dataDaNoticia(a) < dataDaNoticia(b) ? 1 : -1));
}

export function proximosEventos(ctx: Ctx) {
  const hoje = ctx.agora.toISOString().slice(0, 10);
  return exibiveis(ctx, ctx.d.eventos)
    .filter((e) => e.data >= hoje)
    .sort((a, b) => (a.data === b.data ? a.id - b.id : a.data < b.data ? -1 : 1));
}

export function home(ctx: Ctx): HtmlSeguro {
  const { d } = ctx;
  const banners = porOrdem(ativos(d.banners).filter((b) => b.ativo));
  const atalhos = porOrdem(ativos(d.atalhos));
  const noticias = noticiasPara(ctx).slice(0, 3);
  const eventos = proximosEventos(ctx).slice(0, 3);
  const c = d.config;
  const email = c.email;

  return html`${
    banners.length
      ? html`<section class="hero" aria-roledescription="carrossel" aria-label="Destaques">
          ${banners.map(
            (b, i) =>
              html`<div
                class="slide ${ESTILO_SLIDE[b.estilo]} ${i === 0 ? "on" : ""}"
                role="group"
                aria-label="${i + 1} de ${banners.length}"
              >
                <div class="swoosh"></div>
                <div class="wrap">
                  ${b.etiqueta ? html`<span class="tag" ${ed(ctx, "banners", b.id, "etiqueta")}>${b.etiqueta}</span>` : ""}${
                    i === 0
                      ? html`<h1${ed(ctx, "banners", b.id, "titulo")}>${b.titulo}</h1>`
                      : html`<h2${ed(ctx, "banners", b.id, "titulo")}>${b.titulo}</h2>`
                  }${b.texto ? html`<p${ed(ctx, "banners", b.id, "texto")}>${b.texto}</p>` : ""}${
                    b.botao_texto
                      ? html`<a
                          class="btn ${BOTAO_SLIDE[b.estilo]}"
                          href="${linkSeguro(b.botao_link)}"
                          ${ed(ctx, "banners", b.id, "botao_texto")}
                          >${b.botao_texto}</a
                        >`
                      : ""
                  }
                </div>
              </div>`,
          )}
          ${
            banners.length > 1
              ? html`<div class="hero-ctrl">
                  <div class="wrap">
                    ${banners.map(
                      (_, i) =>
                        html`<button
                          class="dot ${i === 0 ? "on" : ""}"
                          aria-label="Destaque ${i + 1}"
                          data-slide="${i}"
                        ></button>`,
                    )}<button class="arrow" aria-label="Pausar destaques" data-pausar>❚❚</button>
                  </div>
                </div>`
              : ""
          }
        </section>`
      : ""
  }
${
  atalhos.length
    ? html`<nav class="shortcuts" aria-label="Acesso rápido">
        <div class="wrap">
          <ul>
            ${atalhos.map(
              (a) =>
                html`<li><a href="${linkSeguro(a.link)}"><span class="ic">${icone(a.icone)}</span><span${ed(ctx, "atalhos", a.id, "rotulo")}>${a.rotulo}</span></a></li>`,
            )}
          </ul>
        </div>
      </nav>`
    : ""
}
<section class="block"><div class="wrap home-grid">
  <div><div class="sec-head"><h2>Notícias</h2><a href="/noticias">Todas as notícias</a></div>
    <div class="news">${noticias.map((n, i) => cartaoNoticia(ctx, n, i))}</div></div>
  <div><div class="sec-head"><h2>Agenda</h2><a href="/agenda">Agenda completa</a></div>
    <ul class="events">${eventos.map((e) => itemEvento(ctx, e))}</ul></div>
</div></section>
<section class="contact-band"><div class="wrap">
  <div><h2>Atendimento</h2><p${ed(ctx, "config", 1, "endereco")}>${c.endereco}${c.cep ? html`<br />CEP ${c.cep}` : ""}</p><p${ed(ctx, "config", 1, "horario")}>${c.horario}</p><p><span${ed(ctx, "config", 1, "telefone")}>${c.telefone}</span>${email ? html` &nbsp;|&nbsp; <a href="/contato" ${ed(ctx, "config", 1, "email")}>${email}</a>` : ""}</p></div>
  <div><h2>Links úteis</h2><ul class="links">${c.links_uteis.map((l) => html`<li><a href="${linkSeguro(l.url)}" rel="noopener">${l.rotulo}</a></li>`)}</ul></div>
  <div><h2>Redes sociais</h2><ul class="links">${c.instagram ? html`<li><a href="${linkSeguro(c.instagram)}" rel="noopener">Instagram</a></li>` : ""}${c.facebook ? html`<li><a href="${linkSeguro(c.facebook)}" rel="noopener">Facebook</a></li>` : ""}<li><a href="/contato">WhatsApp</a></li></ul></div>
</div></section>`;
}
