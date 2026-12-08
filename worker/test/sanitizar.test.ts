import { describe, expect, it } from "vitest";
import { sanitizarHtml } from "../src/services/sanitizar";

describe("sanitizarHtml", () => {
  it("remove scripts, manipuladores de evento e links javascript:", async () => {
    const limpo = await sanitizarHtml(
      '<script>alert(1)</script><p onclick="roubar()">Oi <strong>mundo</strong> <a href="javascript:alert(1)">ruim</a> <a href="https://exemplo.com/x">bom</a></p>',
    );
    expect(limpo).not.toContain("<script");
    expect(limpo).not.toContain("alert(1)");
    expect(limpo).not.toContain("onclick");
    expect(limpo).not.toContain("javascript:");
    expect(limpo).toContain("<strong>mundo</strong>");
    expect(limpo).toContain('<a href="https://exemplo.com/x"');
    expect(limpo).toContain(">bom</a>");
  });

  it("mantém a formatação permitida", async () => {
    const entrada =
      "<h2>Título</h2><h3>Sub</h3><p>Texto <em>itálico</em> <u>sublinhado</u><br>linha</p><ul><li>a</li></ul><ol><li>b</li></ol><blockquote>cita</blockquote>";
    expect(await sanitizarHtml(entrada)).toBe(entrada.replace("<br>", "<br>"));
  });

  it("aceita links http, https, mailto e caminhos do próprio site", async () => {
    for (const href of ["http://a.com", "https://a.com", "mailto:a@b.com", "/documentos/piso"]) {
      expect(await sanitizarHtml(`<a href="${href}">x</a>`)).toContain(`href="${href}"`);
    }
  });

  it("recusa esquemas perigosos mesmo disfarçados", async () => {
    for (const href of [
      "JaVaScRiPt:alert(1)",
      "  javascript:alert(1)",
      "data:text/html;base64,PHNjcmlwdD4=",
      "//evil.com/x",
      "vbscript:x",
      "java&#x09;script:alert(1)",
    ]) {
      const limpo = await sanitizarHtml(`<a href="${href}">x</a>`);
      expect(limpo, href).not.toMatch(/href=/i);
    }
  });

  it("deixa imagens só com src permitido e alt", async () => {
    const limpo = await sanitizarHtml(
      '<img src="/midia/2026/12/a.webp" alt="Foto" onerror="x()" style="x"><img src="javascript:x"><img src="https://a.com/b.png">',
    );
    expect(limpo).toContain('<img src="/midia/2026/12/a.webp" alt="Foto">');
    expect(limpo).not.toContain("onerror");
    expect(limpo).not.toContain("javascript:");
    expect(limpo).toContain('src="https://a.com/b.png"');
  });

  it("descarta elementos perigosos com o conteúdo e desembrulha os desconhecidos", async () => {
    const limpo = await sanitizarHtml(
      '<style>p{}</style><iframe src="x">dentro</iframe><svg><circle/></svg><div class="x"><span style="color:red">texto solto</span></div><!-- comentário -->',
    );
    expect(limpo).toBe("texto solto");
  });

  it("remove atributos de elementos permitidos", async () => {
    expect(await sanitizarHtml('<p class="a" style="x" id="y" data-x="1">oi</p>')).toBe(
      "<p>oi</p>",
    );
  });

  it("devolve texto vazio para entrada vazia", async () => {
    expect(await sanitizarHtml("")).toBe("");
  });
});
