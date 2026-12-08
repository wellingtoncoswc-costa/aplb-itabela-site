import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { criarApp } from "../src/app";
import { createContainer } from "../src/container";
import type { Env } from "../src/env";
import { RelogioFixo } from "../src/infra/clock";
import { semear } from "../src/seed/semente";
import { limparBanco } from "./ajuda";
import { criarSessao } from "./sessao";

const ctx = {
  waitUntil: () => {},
  passThroughOnException: () => {},
} as unknown as ExecutionContext;
const relogio = new RelogioFixo(new Date("2026-12-08T12:00:00.000Z"));
const app = criarApp((e: Env, c: ExecutionContext) => createContainer(e, c, { clock: relogio }));
const MB = 1024 * 1024;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Resposta = any;

/** Monta bytes de um arquivo de teste: cabeçalho real + enchimento até o tamanho pedido. */
function com(cabecalho: number[] | string, tamanho = 0): Uint8Array<ArrayBuffer> {
  const cab =
    typeof cabecalho === "string" ? [...cabecalho].map((c) => c.charCodeAt(0)) : cabecalho;
  const bytes = new Uint8Array(Math.max(tamanho, cab.length + 16));
  bytes.set(cab);
  return bytes;
}
const u16 = (n: number) => [n >> 8, n & 255];
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const jpeg = (l: number, a: number, tam = 0) =>
  com([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, ...u16(a), ...u16(l), 0x03], tam);
const png = (l: number, a: number) =>
  com([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
    0,
    0,
    0,
    13,
    0x49,
    0x48,
    0x44,
    0x52,
    ...u32(l),
    ...u32(a),
  ]);
const webp = (l: number, a: number) =>
  com([
    ...[..."RIFF"].map((c) => c.charCodeAt(0)),
    0,
    0,
    0,
    0,
    ...[..."WEBPVP8X"].map((c) => c.charCodeAt(0)),
    10,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    (l - 1) & 255,
    ((l - 1) >> 8) & 255,
    0,
    (a - 1) & 255,
    ((a - 1) >> 8) & 255,
    0,
  ]);
const pdf = (tam = 0) => com("%PDF-1.4\n", tam);

let admin = "";
let editor = "";

beforeEach(async () => {
  await limparBanco();
  relogio.definir(new Date("2026-12-08T12:00:00.000Z"));
  admin = await criarSessao(relogio.agora().toISOString(), "admin@exemplo.com", "admin");
  editor = await criarSessao(relogio.agora().toISOString(), "editor@exemplo.com", "editor");
  const listados = await env.MIDIA.list();
  await Promise.all(listados.objects.map((o) => env.MIDIA.delete(o.key)));
});

async function enviar(
  token: string | null,
  bytes: Uint8Array<ArrayBuffer> | null,
  nome = "foto.jpg",
  tipo = "image/jpeg",
) {
  const form = new FormData();
  if (bytes) form.set("arquivo", new File([bytes], nome, { type: tipo }));
  return chamar("POST", "/api/midias", token, form);
}

async function chamar(metodo: string, caminho: string, token: string | null, corpo?: BodyInit) {
  const headers: Record<string, string> = { "X-Requested-With": "painel" };
  if (token) headers["Cookie"] = `sessao=${token}`;
  const r = await app.request(
    caminho,
    { method: metodo, headers, ...(corpo ? { body: corpo } : {}) },
    env,
    ctx,
  );
  const texto = await r.text();
  let json: Resposta = null;
  try {
    json = JSON.parse(texto);
  } catch {
    /* não é JSON */
  }
  return { status: r.status, json, texto };
}

async function json(metodo: string, caminho: string, token: string, corpo: unknown) {
  const r = await app.request(
    caminho,
    {
      method: metodo,
      headers: {
        "X-Requested-With": "painel",
        "Content-Type": "application/json",
        Cookie: `sessao=${token}`,
      },
      body: JSON.stringify(corpo),
    },
    env,
    ctx,
  );
  return { status: r.status, json: (await r.json()) as Resposta };
}

describe("envio de arquivos", () => {
  it("guarda uma foto JPEG no R2 e registra tamanho e dimensões", async () => {
    const bytes = jpeg(40, 30, 2000);
    const r = await enviar(editor, bytes, "Foto da assembleia.jpg");
    expect(r.status, r.texto).toBe(201);
    expect(r.json).toMatchObject({
      tipo: "imagem",
      nome_original: "Foto da assembleia.jpg",
      tamanho: 2000,
      largura: 40,
      altura: 30,
    });
    expect(r.json.chave_r2).toMatch(/^2026\/12\/[0-9a-f]{16}\.jpg$/);
    const objeto = await env.MIDIA.get(r.json.chave_r2);
    expect(objeto?.httpMetadata?.contentType).toBe("image/jpeg");
    expect((await objeto?.arrayBuffer())?.byteLength).toBe(2000);
    const publico = await app.request(`/midia/${r.json.chave_r2}`, {}, env, ctx);
    expect(publico.status).toBe(200);
  });

  it("lê as dimensões de PNG e WebP e aceita PDF sem dimensões", async () => {
    const a = await enviar(editor, png(120, 80), "a.png", "image/png");
    expect(a.json).toMatchObject({ tipo: "imagem", largura: 120, altura: 80 });
    expect(a.json.chave_r2).toMatch(/\.png$/);
    const b = await enviar(editor, webp(300, 200), "b.webp", "image/webp");
    expect(b.json).toMatchObject({ largura: 300, altura: 200 });
    expect(b.json.chave_r2).toMatch(/\.webp$/);
    const c = await enviar(editor, pdf(5000), "edital.pdf", "application/pdf");
    expect(c.status).toBe(201);
    expect(c.json).toMatchObject({ tipo: "pdf", largura: null, altura: null, tamanho: 5000 });
    expect(c.json.chave_r2).toMatch(/\.pdf$/);
  });

  it("devolve o mesmo registro quando o arquivo já foi enviado", async () => {
    const primeiro = await enviar(editor, jpeg(10, 10, 500));
    const segundo = await enviar(editor, jpeg(10, 10, 500), "outro-nome.jpg");
    expect(segundo.status).toBe(200);
    expect(segundo.json.id).toBe(primeiro.json.id);
    expect((await chamar("GET", "/api/midias", editor)).json).toHaveLength(1);
  });

  it("recusa PDF falso (executável com nome .pdf)", async () => {
    const r = await enviar(editor, com("MZ\x90\x00 programa"), "boleto.pdf", "application/pdf");
    expect(r.status).toBe(400);
    expect(r.json.erro).toBe("Este arquivo não é um PDF de verdade.");
    expect((await env.MIDIA.list()).objects).toHaveLength(0);
  });

  it("recusa imagem falsa (texto com nome .jpg)", async () => {
    const r = await enviar(editor, com("isto é um texto"), "foto.jpg");
    expect(r.status).toBe(400);
    expect(r.json.erro).toBe("Este arquivo não é uma imagem de verdade.");
  });

  it("recusa GIF e outros formatos", async () => {
    const r = await enviar(editor, com("GIF89a"), "animacao.gif", "image/gif");
    expect(r.status).toBe(400);
    expect(r.json.erro).toBe("Envie fotos em JPG, PNG ou WebP, ou documentos em PDF.");
  });

  it("limita PDF a 20 MB", async () => {
    expect((await enviar(editor, pdf(20 * MB), "ok.pdf", "application/pdf")).status).toBe(201);
    const r = await enviar(editor, pdf(21 * MB), "grande.pdf", "application/pdf");
    expect(r.status).toBe(413);
    expect(r.json.erro).toBe("O PDF passa de 20 MB. Reduza o arquivo e tente de novo.");
  });

  it("limita imagem a 5 MB", async () => {
    const r = await enviar(editor, jpeg(10, 10, 5 * MB + 1));
    expect(r.status).toBe(413);
    expect(r.json.erro).toBe(
      "A imagem é grande demais. Envie de novo pelo painel, que ele reduz a foto.",
    );
    expect((await enviar(editor, jpeg(10, 10, 5 * MB))).status).toBe(201);
  });

  it("pede o arquivo e a sessão", async () => {
    const sem = await enviar(editor, null);
    expect(sem.status).toBe(400);
    expect(sem.json.erro).toBe("Escolha um arquivo para enviar.");
    expect((await enviar(null, jpeg(10, 10))).status).toBe(401);
  });

  it("guarda só o nome do arquivo, sem pastas", async () => {
    const r = await enviar(editor, jpeg(10, 10, 100), "C:\\Users\\ana\\Desktop\\foto.jpg");
    expect(r.json.nome_original).toBe("foto.jpg");
  });
});

describe("lista e exclusão", () => {
  it("lista do mais novo para o mais antigo e filtra por tipo", async () => {
    const foto = await enviar(editor, jpeg(10, 10, 100));
    const doc = await enviar(editor, pdf(100), "a.pdf", "application/pdf");
    expect(
      (await chamar("GET", "/api/midias", editor)).json.map((m: { id: number }) => m.id),
    ).toEqual([doc.json.id, foto.json.id]);
    expect((await chamar("GET", "/api/midias?tipo=pdf", editor)).json).toHaveLength(1);
    expect((await chamar("GET", "/api/midias?tipo=imagem", editor)).json[0].id).toBe(foto.json.id);
    expect((await chamar("GET", "/api/midias?tipo=video", editor)).status).toBe(400);
    expect((await chamar("GET", "/api/midias", null)).status).toBe(401);
  });

  it("exclui o arquivo do banco e do R2 quando ninguém o usa", async () => {
    const m = await enviar(editor, jpeg(10, 10, 100));
    const r = await chamar("DELETE", `/api/midias/${m.json.id}`, editor);
    expect(r.status, r.texto).toBe(200);
    expect(await env.MIDIA.get(m.json.chave_r2)).toBeNull();
    expect((await chamar("GET", "/api/midias", editor)).json).toHaveLength(0);
    expect((await chamar("DELETE", `/api/midias/${m.json.id}`, editor)).status).toBe(404);
  });

  it("não exclui arquivo em uso e diz em quantos lugares", async () => {
    await semear(env.DB);
    const m = await enviar(editor, jpeg(10, 10, 100));
    const categoria = (await env.DB.prepare("SELECT id FROM doc_categorias LIMIT 1").first<{
      id: number;
    }>())!.id;
    await json("POST", "/api/r/noticias", admin, {
      titulo: "Com capa",
      categoria: "G",
      capa_midia_id: m.json.id,
    });
    await json("POST", "/api/r/documentos", admin, {
      categoria_id: categoria,
      numero: "1/2027",
      data: "2027-01-01",
      midia_id: m.json.id,
    });
    const r = await chamar("DELETE", `/api/midias/${m.json.id}`, editor);
    expect(r.status).toBe(409);
    expect(r.json.erro).toBe("Este arquivo está em uso em 2 lugares.");
    expect(await env.MIDIA.get(m.json.chave_r2)).not.toBeNull();
  });

  it("conta a foto usada dentro do texto de uma notícia (singular)", async () => {
    await semear(env.DB);
    const m = await enviar(editor, jpeg(10, 10, 100));
    await json("POST", "/api/r/noticias", admin, {
      titulo: "Com foto no texto",
      categoria: "G",
      corpo: `<p><img src="/midia/${m.json.chave_r2}" alt="Foto"></p>`,
    });
    const r = await chamar("DELETE", `/api/midias/${m.json.id}`, editor);
    expect(r.status).toBe(409);
    expect(r.json.erro).toBe("Este arquivo está em uso em 1 lugar.");
  });

  it("continua protegendo o arquivo usado por um item que está na lixeira", async () => {
    await semear(env.DB);
    const m = await enviar(editor, jpeg(10, 10, 100));
    const n = await json("POST", "/api/r/noticias", admin, {
      titulo: "Na lixeira",
      categoria: "G",
      capa_midia_id: m.json.id,
    });
    await chamar("DELETE", `/api/r/noticias/${n.json.id}`, admin);
    expect((await chamar("DELETE", `/api/midias/${m.json.id}`, editor)).status).toBe(409);
  });
});
