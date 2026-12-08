import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { criarApp } from "../src/app";

const ctx = {
  waitUntil: () => {},
  passThroughOnException: () => {},
} as unknown as ExecutionContext;
const app = criarApp();
const pedir = (caminho: string) => app.request(caminho, {}, env, ctx);

describe("painel (aplicativo de página única)", () => {
  it("entrega a página do painel em qualquer rota de /painel", async () => {
    for (const caminho of ["/painel/", "/painel/entrar", "/painel/noticias/12/editar"]) {
      const r = await pedir(caminho);
      expect(r.status, caminho).toBe(200);
      expect(r.headers.get("Content-Type")).toContain("text/html");
      expect(await r.text()).toContain('<div id="root"></div>');
    }
  });

  it("leva /painel para /painel/", async () => {
    const r = await pedir("/painel");
    const destino = r.headers.get("Location");
    expect(
      r.status === 200 || (r.status >= 300 && r.status < 400 && destino?.endsWith("/painel/")),
    ).toBe(true);
  });

  it("entrega os arquivos do painel com cache longo, e 404 para arquivo que não existe", async () => {
    const pagina = await (await pedir("/painel/")).text();
    const js = /src="(\/painel\/assets\/[^"]+\.js)"/.exec(pagina)?.[1];
    expect(js).toBeTruthy();
    const r = await pedir(js!);
    expect(r.status).toBe(200);
    expect(r.headers.get("Content-Type")).toContain("javascript");
    expect(r.headers.get("Cache-Control")).toContain("immutable");
    expect((await pedir("/painel/assets/nao-existe.js")).status).toBe(404);
  });

  it("não interfere na API nem no site", async () => {
    expect((await pedir("/api/auth/eu")).status).toBe(401);
    const site = await pedir("/");
    expect(site.status).toBe(200);
    expect(await site.text()).not.toContain('<div id="root">');
  });

  it("a página do painel não é guardada no cache do navegador", async () => {
    expect((await pedir("/painel/entrar")).headers.get("Cache-Control")).toContain("no-cache");
  });
});
