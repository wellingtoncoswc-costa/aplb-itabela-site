/**
 * Limpeza do HTML escrito no editor de texto. É uma lista de permissões: o que não está aqui sai.
 * A página pública confia neste resultado, então só entra no banco depois de passar por aqui.
 */
const PERMITIDAS: Record<string, readonly string[]> = {
  p: [],
  br: [],
  strong: [],
  em: [],
  u: [],
  h2: [],
  h3: [],
  ul: [],
  ol: [],
  li: [],
  blockquote: [],
  a: ["href"],
  img: ["src", "alt"],
};

/** Elementos que somem junto com o que está dentro deles (os demais desconhecidos só perdem a marcação). */
const DESCARTADAS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
  "template",
  "noscript",
  "textarea",
  "title",
  "head",
  "select",
  "form",
  "button",
  "input",
  "audio",
  "video",
  "canvas",
  "applet",
  "frame",
  "frameset",
  "link",
  "meta",
  "base",
]);

const RESTO = String.raw`[^\s<>"']*`;
/** Endereços aceitos em links: http(s), e-mail ou caminho do próprio site (nunca `//outro-site`). */
const LINK_OK = new RegExp(
  String.raw`^(?:https?://${RESTO}|mailto:${RESTO}|/(?:[A-Za-z0-9_~%.?#-]${RESTO})?)$`,
  "i",
);
const IMAGEM_OK = new RegExp(String.raw`^(?:https?://${RESTO}|/[A-Za-z0-9_~%.-]${RESTO})$`, "i");

export async function sanitizarHtml(html: string): Promise<string> {
  if (html === "") return "";
  const resposta = new HTMLRewriter()
    .on("*", {
      element(el) {
        const tag = el.tagName.toLowerCase();
        if (DESCARTADAS.has(tag)) {
          el.remove();
          return;
        }
        const permitidos = PERMITIDAS[tag];
        if (!permitidos) {
          el.removeAndKeepContent();
          return;
        }
        for (const atributo of [...el.attributes]) {
          const nome = atributo[0] ?? "";
          if (!permitidos.includes(nome.toLowerCase())) el.removeAttribute(nome);
        }
        if (tag === "a") {
          const href = el.getAttribute("href");
          if (href === null || !LINK_OK.test(href)) el.removeAndKeepContent();
        } else if (tag === "img") {
          const src = el.getAttribute("src");
          if (src === null || !IMAGEM_OK.test(src)) el.remove();
        }
      },
    })
    .onDocument({
      comments(c) {
        c.remove();
      },
    })
    .transform(new Response(html));
  return resposta.text();
}
