/** Template de HTML que escapa tudo por padrão. Só `raw()` e resultados de `html` passam sem escape. */
export class HtmlSeguro {
  constructor(readonly valor: string) {}
  toString(): string {
    return this.valor;
  }
}

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function esc(valor: unknown): string {
  return String(valor).replace(/[&<>"']/g, (c) => ESCAPES[c] ?? c);
}

/** Marca um trecho como já seguro (HTML sanitizado no salvamento, ou markup escrito neste código). */
export function raw(valor: string): HtmlSeguro {
  return new HtmlSeguro(valor);
}

type Interpolavel = HtmlSeguro | string | number | boolean | null | undefined | Interpolavel[];

function converter(v: Interpolavel): string {
  if (v === null || v === undefined || v === false || v === true) return "";
  if (v instanceof HtmlSeguro) return v.valor;
  if (Array.isArray(v)) return v.map(converter).join("");
  return esc(v);
}

export function html(textos: TemplateStringsArray, ...valores: Interpolavel[]): HtmlSeguro {
  let saida = "";
  textos.forEach((t, i) => {
    saida += t;
    if (i < valores.length) saida += converter(valores[i]);
  });
  return new HtmlSeguro(saida);
}
