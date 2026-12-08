import { describe, expect, it } from "vitest";
import { renderRota } from "../src/site/rotas";
import { visiveis } from "../src/site/dados";
import { esc, html, raw } from "../src/site/html";
import { AGORA, dadosExemplo } from "./fixture";

const render = (
  caminho: string,
  dados = dadosExemplo(),
  modo: "publico" | "previa" = "publico",
  turnstileSiteKey?: string,
) => {
  const [path = "/", query = ""] = caminho.split("?");
  return renderRota(path, new URLSearchParams(query), dados, {
    agora: AGORA,
    modo,
    ...(turnstileSiteKey ? { turnstileSiteKey } : {}),
  });
};

describe("html", () => {
  it("escapa interpolações e preserva raw", () => {
    expect(html`<p>${"<b>"}</p>`.valor).toBe("<p>&lt;b&gt;</p>");
    expect(html`<p>${raw("<b>")}</p>`.valor).toBe("<p><b></p>");
    const itens = ["a", "<"].map((x) => html`<li>${x}</li>`);
    expect(html`<ul>${itens}</ul>`.valor).toBe("<ul><li>a</li><li>&lt;</li></ul>");
    expect(esc(`"'&`)).toBe("&quot;&#39;&amp;");
  });
});

describe("visiveis", () => {
  it("mostra publicadas e agendadas vencidas, da mais recente para a mais antiga", () => {
    const slugs = visiveis(dadosExemplo().noticias, AGORA).map((n) => n.slug);
    expect(slugs).toEqual([
      "agendada-passada",
      "assembleia-dezembro",
      "piso-2027",
      "jornada-pedagogica",
      "representantes",
    ]);
  });
  it("esconde as excluídas", () => {
    const d = dadosExemplo();
    const n = d.noticias.map((x) =>
      x.id === 1 ? { ...x, excluido_em: "2026-12-02T00:00:00Z" } : x,
    );
    expect(visiveis(n, AGORA).map((x) => x.slug)).not.toContain("assembleia-dezembro");
  });
});

describe("página inicial", () => {
  it("mostra o primeiro banner ativo e as 3 notícias mais recentes", () => {
    const { status, html: h } = render("/");
    expect(status).toBe(200);
    expect(h).toContain("Dia 12, a categoria decide o reajuste");
    expect(h).not.toContain("Banner desativado");
    expect(h).toContain("Notícia agendada que já venceu");
    expect(h).toContain("Assembleia geral discute reajuste");
    expect(h).toContain("Entenda como o novo piso afeta os salários");
    expect(h).not.toContain("Inscrições para representantes por escola");
  });
  it("mostra só eventos futuros na agenda da página inicial", () => {
    const { html: h } = render("/");
    expect(h).toContain("Assembleia geral da categoria");
    expect(h).not.toContain("Ato já realizado");
  });
  it("usa os dados de contato da configuração", () => {
    const { html: h } = render("/");
    expect(h).toContain("Rua Exemplo, 100, Centro, Itabela (BA)");
    expect(h).toContain("contato@aplbitabela.com.br");
  });
  it("corresponde ao snapshot", () => {
    const h = render("/").html;
    const principal = h.slice(h.indexOf('<main id="main">'), h.indexOf("</main>") + 7);
    expect(principal).toMatchSnapshot();
  });
});

describe("notícias", () => {
  it("abre a notícia pelo endereço com o corpo já sanitizado", () => {
    const { status, html: h } = render("/noticias/assembleia-dezembro");
    expect(status).toBe(200);
    expect(h).toContain("<p>Corpo de assembleia-dezembro</p>");
  });
  it("responde 404 para endereço inexistente", () => {
    const { status, html: h } = render("/noticias/nao-existe");
    expect(status).toBe(404);
    expect(h).toContain("Página não encontrada");
  });
  it("não mostra rascunho nem agendada futura, mas mostra agendada vencida", () => {
    expect(render("/noticias/rascunho-secreto").status).toBe(404);
    expect(render("/noticias/agendada-futura").status).toBe(404);
    expect(render("/noticias/agendada-passada").status).toBe(200);
  });
  it("filtra a lista por categoria", () => {
    const d = dadosExemplo();
    d.noticias = d.noticias.map((n) => (n.id === 2 ? { ...n, categoria: "Piso salarial" } : n));
    const { html: h } = render("/noticias?categoria=Piso%20salarial", d);
    expect(h).toContain("Entenda como o novo piso afeta os salários");
    expect(h).not.toContain("Assembleia geral discute reajuste");
  });
  it("escapa HTML no título", () => {
    const d = dadosExemplo();
    d.noticias = d.noticias.map((n) =>
      n.id === 1 ? { ...n, titulo: "<script>alert(1)</script>" } : n,
    );
    const { html: h } = render("/", d);
    expect(h).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(h).not.toContain("<script>alert(1)");
  });
});

describe("links vindos do painel", () => {
  it("troca endereços javascript: por # no botão do banner", () => {
    const d = dadosExemplo();
    d.banners = d.banners.map((b) =>
      b.id === 1 ? { ...b, botao_link: "javascript:alert(1)" } : b,
    );
    const { html: h } = render("/", d);
    expect(h).not.toContain("javascript:");
  });
});

describe("documentos", () => {
  it("lista só os publicados da categoria, com link para o arquivo", () => {
    const { status, html: h } = render("/documentos/convocacoes");
    expect(status).toBe(200);
    expect(h).toContain("Edital de convocação 012/2026");
    expect(h).toContain('href="/midia/2026/12/edital012.pdf"');
    expect(h).toContain("Edital de convocação 011/2026");
    expect(h).not.toContain("Convocação em rascunho");
    expect(h).not.toContain("Tabela salarial 2026");
  });
  it("responde 404 para categoria inexistente", () => {
    expect(render("/documentos/nao-existe").status).toBe(404);
  });
});

describe("busca", () => {
  it("encontra notícia e documento", () => {
    const { html: h } = render("/busca?q=piso");
    expect(h).toContain("Entenda como o novo piso afeta os salários");
    expect(h).toContain("Tabela salarial 2026");
  });
  it("orienta quando nada é encontrado", () => {
    expect(render("/busca?q=zzzz").html).toContain("Nada encontrado");
  });
  it("não busca em rascunhos", () => {
    expect(render("/busca?q=rascunho").html).not.toContain("Rascunho que não pode aparecer");
  });
});

describe("demais páginas", () => {
  it.each([
    ["/agenda", "Reunião com a Secretaria"],
    ["/galeria", "Dia do Professor"],
    ["/galeria/dia-do-professor", "Homenagem aos aposentados"],
    ["/diretoria", "Ana Paula Ribeiro"],
    ["/estrutura", "Fernanda Alves"],
    ["/institucional/historia", "Texto da história."],
    ["/privacidade", "Texto de privacidade."],
    ["/duvidas", "Quem pode se filiar?"],
    ["/mapa-do-site", "Galeria de fotos"],
    ["/filie-se", "Enviar pedido de filiação"],
    ["/contato", "Enviar mensagem"],
  ])("%s responde 200 e mostra o conteúdo", (caminho, trecho) => {
    const r = render(caminho);
    expect(r.status).toBe(200);
    expect(r.html).toContain(trecho);
  });
  it("menu mostra os subitens", () => {
    expect(render("/").html).toContain('href="/diretoria"');
  });
});

describe("modo prévia e formulários", () => {
  it("prévia marca os campos editáveis e não carrega scripts", () => {
    const { html: h } = render("/", dadosExemplo(), "previa", "chave");
    expect(h).toContain('data-edit="banners:1:titulo"');
    expect(h).not.toContain("<script");
    expect(h).not.toContain("challenges.cloudflare.com");
  });
  it("público não expõe data-edit", () => {
    expect(render("/").html).not.toContain("data-edit");
  });
  it("formulário público inclui o Turnstile quando há chave", () => {
    const h = render("/contato", dadosExemplo(), "publico", "chave-site").html;
    expect(h).toContain("challenges.cloudflare.com/turnstile");
    expect(h).toContain('data-sitekey="chave-site"');
  });
  it("sem chave, não inclui o Turnstile", () => {
    expect(render("/contato").html).not.toContain("challenges.cloudflare.com");
  });
});
