import { exports } from "cloudflare:workers";
import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { criarApp } from "../src/app";
import { createContainer } from "../src/container";
import { RelogioFixo } from "../src/infra/clock";
import { D1Repositorio } from "../src/infra/d1-repository";
import { RECURSOS } from "../src/repos/recursos";
import { semear } from "../src/seed/semente";
import { limparBanco } from "./ajuda";

const buscar = (caminho: string, init?: RequestInit) =>
  exports.default.fetch(new Request(`https://aplbitabela.com.br${caminho}`, init));

const ctx = {
  waitUntil: () => {},
  passThroughOnException: () => {},
} as unknown as ExecutionContext;
const relogio = new RelogioFixo(new Date("2026-12-08T12:00:00.000Z"));
const noticias = () => new D1Repositorio(env.DB, RECURSOS.noticias, relogio);

const nova = (slug: string, extra: Record<string, unknown> = {}) => ({
  slug,
  titulo: `Título ${slug}`,
  resumo: "",
  corpo: `<p>Corpo ${slug}</p>`,
  capa_midia_id: null,
  categoria: "Geral",
  destaque: false,
  status: "publicado",
  publicar_em: "2026-12-01T09:00:00.000Z",
  autor_id: null,
  ...extra,
});

beforeEach(async () => {
  await limparBanco();
  await semear(env.DB);
  const container = createContainer(env, ctx);
  await container.cache.purgarTudo();
});

describe("site público", () => {
  it("serve a página inicial com o banner da semente e cache de 60 segundos", async () => {
    const r = await buscar("/");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toContain("text/html");
    expect(r.headers.get("cache-control")).toBe("public, max-age=60");
    expect(await r.text()).toContain("Dia 12, a categoria decide o reajuste");
  });

  it("abre uma notícia publicada pelo endereço", async () => {
    const r = await buscar("/noticias/piso-2027");
    expect(r.status).toBe(200);
    expect(await r.text()).toContain(
      "Entenda como o novo piso nacional afeta os salários em Itabela",
    );
  });

  it("responde 404 com a página do site para um endereço que não existe", async () => {
    const r = await buscar("/noticias/nao-existe");
    expect(r.status).toBe(404);
    expect(r.headers.get("content-type")).toContain("text/html");
    expect(await r.text()).toContain("Página não encontrada");
  });

  it("não mostra notícia em rascunho", async () => {
    await noticias().criar(nova("secreta", { status: "rascunho" }));
    expect((await buscar("/noticias/secreta")).status).toBe(404);
  });

  it("não mostra agendada no futuro e mostra depois que a hora chega", async () => {
    await noticias().criar(
      nova("depois", { status: "agendado", publicar_em: "2026-12-20T09:00:00.000Z" }),
    );
    const fabrica = (clock: RelogioFixo) => criarApp((e, c) => createContainer(e, c, { clock }));
    const antes = await fabrica(relogio).request("/noticias/depois", {}, env, ctx);
    expect(antes.status).toBe(404);
    const depois = await fabrica(new RelogioFixo(new Date("2026-12-21T00:00:00.000Z"))).request(
      "/noticias/depois",
      {},
      env,
      ctx,
    );
    expect(depois.status).toBe(200);
  });

  it("guarda a página em cache e renova depois de purgar", async () => {
    const primeira = await (await buscar("/")).text();
    expect(primeira).toContain("Dia 12, a categoria decide o reajuste");
    await env.DB.prepare(
      "UPDATE banners SET titulo = 'Título novo do banner' WHERE ordem = 1",
    ).run();
    expect(await (await buscar("/")).text()).toContain("Dia 12, a categoria decide o reajuste");
    await createContainer(env, ctx).cache.purgarTudo();
    expect(await (await buscar("/")).text()).toContain("Título novo do banner");
  });

  it("entrega arquivos do R2 com cache de um ano", async () => {
    await env.MIDIA.put("2026/12/edital.pdf", "conteudo-pdf", {
      httpMetadata: { contentType: "application/pdf" },
    });
    const r = await buscar("/midia/2026/12/edital.pdf");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("application/pdf");
    expect(r.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(await r.text()).toBe("conteudo-pdf");
  });

  it("responde 404 para arquivo inexistente e recusa caminhos com ..", async () => {
    expect((await buscar("/midia/2026/12/nao-existe.pdf")).status).toBe(404);
    expect((await buscar("/midia/..%2Fsegredo")).status).toBe(404);
  });

  it("serve a logo e as fontes como arquivos estáticos", async () => {
    const logo = await buscar("/assets/logo-aplb.png");
    expect(logo.status).toBe(200);
    expect(logo.headers.get("content-type")).toBe("image/png");
    expect((await buscar("/assets/fontes/barlow-latin-400-normal.woff2")).status).toBe(200);
  });

  it("redireciona www para o domínio sem www", async () => {
    const r = await exports.default.fetch(
      new Request("https://www.aplbitabela.com.br/noticias?categoria=Piso", { redirect: "manual" }),
    );
    expect(r.status).toBe(301);
    expect(r.headers.get("location")).toBe("https://aplbitabela.com.br/noticias?categoria=Piso");
  });
});
