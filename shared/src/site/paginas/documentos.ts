import { dataCurta, urlMidia } from "../dados";
import { ed, exibiveis, moldura, type Ctx } from "../layout";
import { html, type HtmlSeguro } from "../html";
import { vazio } from "./componentes";

function celulaArquivo(ctx: Ctx, midiaId: number | null): HtmlSeguro {
  const url = urlMidia(ctx.d, midiaId);
  return url
    ? html`<a class="dl" href="${url}" download>Baixar PDF</a>`
    : html`<span class="meta">Sem arquivo</span>`;
}

export function documentosDaCategoria(ctx: Ctx, slug: string): HtmlSeguro | null {
  const cat = ctx.d.docCategorias.find((c) => c.slug === slug && !c.excluido_em);
  if (!cat) return null;
  const docs = exibiveis(ctx, ctx.d.documentos)
    .filter((x) => x.categoria_id === cat.id)
    .sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : b.id - a.id));
  const irmas = ctx.d.docCategorias
    .filter((c) => c.grupo === cat.grupo && !c.excluido_em)
    .sort((a, b) => a.ordem - b.ordem || a.id - b.id);
  const lateral = html`<h2>${cat.grupo}</h2>
    <ul>
      ${irmas.map(
        (c) =>
          html`<li>
            <a class="${c.id === cat.id ? "on" : ""}" href="${`/documentos/${c.slug}`}"
              >${c.nome}</a
            >
          </li>`,
      )}
    </ul>`;
  const corpo = docs.length
    ? html`<div class="filters">
          <label class="sr" for="df">Filtrar documentos</label
          ><input id="df" placeholder="Filtrar por número ou descrição" />
        </div>
        <table class="docs">
          <thead>
            <tr>
              <th>Documento</th>
              <th>Data</th>
              <th>Descrição</th>
              <th>Arquivo</th>
            </tr>
          </thead>
          <tbody id="dt">
            ${docs.map(
              (x) =>
                html`<tr><td class="num"${ed(ctx, "documentos", x.id, "numero")}>${x.numero}</td><td>${dataCurta(x.data)}</td><td${ed(ctx, "documentos", x.id, "descricao")}>${x.descricao}</td><td>${celulaArquivo(ctx, x.midia_id)}</td></tr>`,
            )}
          </tbody>
        </table>
        <p class="empty" id="dempty" hidden>Nenhum documento encontrado. Tente outro termo.</p>`
    : vazio("Ainda não há documentos nesta categoria.");
  return moldura(ctx, cat.nome, [[cat.grupo], [cat.nome]], corpo, lateral);
}
