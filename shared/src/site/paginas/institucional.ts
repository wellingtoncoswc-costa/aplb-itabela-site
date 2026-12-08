import { ativos, linkSeguro, porOrdem, urlMidia } from "../dados";
import { ed, lateralDoGrupo, moldura, type Ctx } from "../layout";
import { html, raw, type HtmlSeguro } from "../html";
import { vazio } from "./componentes";

const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .map((p) => p[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function diretoria(ctx: Ctx): HtmlSeguro {
  const membros = porOrdem(ativos(ctx.d.diretoria));
  const corpo = membros.length
    ? html`<div class="people">
        ${membros.map((m) => {
          const foto = urlMidia(ctx.d, m.foto_midia_id);
          return html`<div class="person"><div class="avatar"${ed(ctx, "diretoria", m.id, "foto_midia_id")}>${foto ? html`<img src="${foto}" alt="" loading="lazy" />` : html`<span aria-hidden="true">${iniciais(m.nome)}</span>`}</div><div class="i"><b${ed(ctx, "diretoria", m.id, "nome")}>${m.nome}</b><span${ed(ctx, "diretoria", m.id, "cargo")}>${m.cargo}</span></div></div>`;
        })}
      </div>`
    : vazio("A diretoria será publicada em breve.");
  return moldura(ctx, "Diretoria", [["Institucional"], ["Diretoria"]], corpo, lateralDoGrupo(ctx));
}

export function estrutura(ctx: Ctx): HtmlSeguro {
  const escolas = porOrdem(ativos(ctx.d.escolas));
  const corpo = html`<div class="prose">
      <p>
        O núcleo é dirigido por uma coordenação eleita pela categoria e conta com um representante
        em cada unidade escolar.
      </p>
    </div>
    ${
      escolas.length
        ? html`<table class="docs">
            <thead>
              <tr>
                <th>Unidade escolar</th>
                <th>Bairro</th>
                <th>Representante</th>
              </tr>
            </thead>
            <tbody>
              ${escolas.map(
                (e) =>
                  html`<tr><td class="num"${ed(ctx, "escolas", e.id, "escola")}>${e.escola}</td><td>${e.bairro}</td><td${ed(ctx, "escolas", e.id, "representante")}>${e.representante}</td></tr>`,
              )}
            </tbody>
          </table>`
        : vazio("Os representantes por escola serão publicados em breve.")
    }`;
  return moldura(
    ctx,
    "Estrutura e representantes por escola",
    [["Institucional"], ["Estrutura"]],
    corpo,
    lateralDoGrupo(ctx),
  );
}

export function paginaLivre(ctx: Ctx, slug: string): HtmlSeguro | null {
  const p = ctx.d.paginas.find((x) => x.slug === slug && !x.excluido_em);
  if (!p) return null;
  const grupo = slug === "privacidade" ? [] : [["Institucional"] as [string]];
  return moldura(
    ctx,
    p.titulo,
    [...grupo, [p.titulo]],
    html`<div class="prose" ${ed(ctx, "paginas", p.id, "corpo")}>${raw(p.corpo)}</div>`,
    lateralDoGrupo({ ...ctx, path: `/institucional/${slug}` }),
  );
}

export function duvidas(ctx: Ctx): HtmlSeguro {
  const itens = porOrdem(ativos(ctx.d.faq));
  const corpo = itens.length
    ? html`<div class="prose">
        ${itens.map(
          (f) =>
            html`<details><summary${ed(ctx, "faq", f.id, "pergunta")}>${f.pergunta}</summary><p${ed(ctx, "faq", f.id, "resposta")}>${f.resposta}</p></details>`,
        )}
      </div>`
    : vazio("As perguntas frequentes serão publicadas em breve.");
  return moldura(ctx, "Dúvidas frequentes", [["Dúvidas frequentes"]], corpo);
}

export function mapaDoSite(ctx: Ctx): HtmlSeguro {
  const todos = ativos(ctx.d.menu);
  const grupos = porOrdem(todos.filter((m) => m.pai_id === null));
  const secoes = grupos.map((g) => {
    const filhos = porOrdem(todos.filter((f) => f.pai_id === g.id));
    return filhos.length
      ? html`<section>
          <h2>${g.rotulo}</h2>
          <ul>
            ${filhos.map((f) => html`<li><a href="${linkSeguro(f.link)}">${f.rotulo}</a></li>`)}
          </ul>
        </section>`
      : "";
  });
  return moldura(
    ctx,
    "Mapa do site",
    [["Mapa do site"]],
    html`<div class="sitemap">
      ${secoes}
      <section>
        <h2>Atendimento</h2>
        <ul>
          <li><a href="/filie-se">Filie-se</a></li>
          <li><a href="/contato">Contato</a></li>
          <li><a href="/duvidas">Dúvidas frequentes</a></li>
          <li><a href="/privacidade">Privacidade</a></li>
        </ul>
      </section>
    </div>`,
  );
}
