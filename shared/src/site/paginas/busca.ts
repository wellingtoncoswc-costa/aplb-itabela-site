import { dataCurta, normalizar } from "../dados";
import { exibiveis, moldura, type Ctx } from "../layout";
import { html, type HtmlSeguro } from "../html";
import { cartaoNoticia, vazio } from "./componentes";
import { noticiasPara } from "./home";

export function busca(ctx: Ctx): HtmlSeguro {
  const q = (ctx.query.get("q") ?? "").trim().slice(0, 100);
  const t = normalizar(q);
  const noticias = t
    ? noticiasPara(ctx).filter((n) =>
        normalizar(`${n.titulo} ${n.resumo} ${n.categoria}`).includes(t),
      )
    : [];
  const categorias = new Map(ctx.d.docCategorias.map((c) => [c.id, c]));
  const docs = t
    ? exibiveis(ctx, ctx.d.documentos).filter((x) =>
        normalizar(`${x.numero} ${x.descricao}`).includes(t),
      )
    : [];

  const corpo = !t
    ? vazio("Digite um termo na busca do topo da página.")
    : noticias.length === 0 && docs.length === 0
      ? vazio(`Nada encontrado para “${q}”. Tente palavras como piso, assembleia ou balancete.`)
      : html`${
          noticias.length
            ? html`<div class="sec-head"><h2>Notícias (${noticias.length})</h2></div>
                <div class="news list">${noticias.map((n, i) => cartaoNoticia(ctx, n, i))}</div>`
            : ""
        }${
          docs.length
            ? html`<div class="sec-head" style="margin-top:34px">
                  <h2>Documentos (${docs.length})</h2>
                </div>
                <table class="docs">
                  <thead>
                    <tr>
                      <th>Documento</th>
                      <th>Categoria</th>
                      <th>Data</th>
                      <th>Descrição</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${docs.map((x) => {
                      const cat = categorias.get(x.categoria_id);
                      return html`<tr>
                        <td class="num">
                          ${cat ? html`<a href="${`/documentos/${cat.slug}`}">${x.numero}</a>` : x.numero}
                        </td>
                        <td>${cat?.nome ?? ""}</td>
                        <td>${dataCurta(x.data)}</td>
                        <td>${x.descricao}</td>
                      </tr>`;
                    })}
                  </tbody>
                </table>`
            : ""
        }`;
  return moldura(
    ctx,
    "Resultados da busca",
    [["Busca"]],
    html`${q ? html`<p class="meta">Você pesquisou por “${q}”.</p>` : ""}${corpo}`,
  );
}

export function naoEncontrada(ctx: Ctx): HtmlSeguro {
  return moldura(
    ctx,
    "Página não encontrada",
    [["Página não encontrada"]],
    html`<p class="empty">
      O endereço não existe ou foi movido. <a href="/">Voltar para o início</a> ou use a busca no
      topo.
    </p>`,
  );
}
