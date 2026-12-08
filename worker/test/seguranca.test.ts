import { env } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { criarApp } from "../src/app";
import { createContainer } from "../src/container";
import type { Env } from "../src/env";
import { RelogioFixo } from "../src/infra/clock";
import { hashSenha } from "../src/infra/senha";
import { NOMES_RECURSOS, RECURSOS } from "../src/repos/recursos";
import { semear } from "../src/seed/semente";
import { exportarBanco } from "../src/services/backup";
import { limparMensagensAntigas } from "../src/services/lgpd";
import { validarSenha } from "../src/services/senha-politica";
import { limparBanco } from "./ajuda";

const ctx = {
  waitUntil: () => {},
  passThroughOnException: () => {},
} as unknown as ExecutionContext;
const relogio = new RelogioFixo(new Date("2026-12-08T12:00:00.000Z"));
const app = criarApp((e: Env, c: ExecutionContext) => createContainer(e, c, { clock: relogio }));

let versaoCache = 5000;
let HASH = "";
let admin = "";
let editor = "";
let editorId = 0;

beforeAll(async () => {
  HASH = await hashSenha("uma-senha-bem-longa-2026");
});

const sha = async (t: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

async function novaSessao(usuarioId: number): Promise<string> {
  const token = `token-${usuarioId}-${Math.random().toString(36).slice(2)}-xxxxxxxxxxxxxxxxxxxxxxxx`;
  await env.DB.prepare(
    "INSERT INTO sessoes (id, usuario_id, expira_em, criado_em) VALUES (?, ?, ?, ?)",
  )
    .bind(await sha(token), usuarioId, "2027-12-31T00:00:00.000Z", relogio.agora().toISOString())
    .run();
  return token;
}

async function pessoa(
  email: string,
  perfil: "admin" | "editor",
): Promise<{ id: number; token: string }> {
  const agora = relogio.agora().toISOString();
  const r = await env.DB.prepare(
    "INSERT INTO usuarios (nome, email, senha_hash, perfil, ativo, criado_em, atualizado_em) VALUES (?, ?, ?, ?, 1, ?, ?)",
  )
    .bind(`Pessoa ${perfil}`, email, HASH, perfil, agora, agora)
    .run();
  const id = Number(r.meta.last_row_id);
  return { id, token: await novaSessao(id) };
}

async function api(
  metodo: string,
  caminho: string,
  token: string | null,
  corpo?: unknown,
  extra: Record<string, string> = {},
) {
  const headers: Record<string, string> = {
    "X-Requested-With": "painel",
    "Content-Type": "application/json",
    ...extra,
  };
  if (token) headers["Cookie"] = `sessao=${token}`;
  const r = await app.request(
    caminho,
    { method: metodo, headers, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) },
    env,
    ctx,
  );
  const texto = await r.text();
  let json: any = null; // eslint-disable-line @typescript-eslint/no-explicit-any
  try {
    json = JSON.parse(texto);
  } catch {
    /* página do site */
  }
  return { status: r.status, json, texto, headers: r.headers };
}

beforeEach(async () => {
  await limparBanco();
  await semear(env.DB);
  relogio.definir(new Date("2026-12-08T12:00:00.000Z"));
  admin = (await pessoa("admin@exemplo.com", "admin")).token;
  const e = await pessoa("editor@exemplo.com", "editor");
  editor = e.token;
  editorId = e.id;
  await env.DB.prepare(
    "INSERT INTO config (chave, valor, atualizado_em) VALUES ('cache_versao', ?, ?)",
  )
    .bind(String(++versaoCache), relogio.agora().toISOString())
    .run();
});

describe("cabeçalhos de segurança", () => {
  it("o site responde com CSP (com hash do script), HSTS, nosniff e Referrer-Policy", async () => {
    const r = await api("GET", "/", null);
    const csp = r.headers.get("Content-Security-Policy") ?? "";
    expect(csp).toContain("default-src 'self'");
    expect(csp).toMatch(/script-src [^;]*'sha256-[A-Za-z0-9+/=]+'/);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(r.headers.get("Strict-Transport-Security")).toContain("max-age=31536000");
    expect(r.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(r.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
  });

  it("a API nunca é guardada em cache", async () => {
    const r = await api("GET", "/api/auth/eu", admin);
    expect(r.headers.get("Cache-Control")).toBe("no-store");
    expect(r.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("o painel só executa scripts do próprio endereço", async () => {
    const r = await api("GET", "/painel/entrar", null);
    expect(r.headers.get("Content-Security-Policy")).toMatch(/script-src 'self'(;|$)/);
  });

  it("a rota de mídia não entrega os backups guardados no mesmo bucket", async () => {
    await env.MIDIA.put("backups/2026-12-07.json", "{}");
    const r = await api("GET", "/midia/backups/2026-12-07.json", null);
    expect(r.status).toBe(404);
  });
});

describe("política de senha", () => {
  const ctxSenha = { email: "maria@exemplo.com" };
  it.each([
    ["aplb2026itabela", "A senha não pode conter o nome do sindicato ou da cidade"],
    ["12345678901", "Esta senha é muito comum. Escolha outra."],
    ["123456789", "Use pelo menos 10 caracteres"],
    ["maria-e-a-senha-2026", "A senha não pode conter o seu e-mail"],
  ])("recusa %s", (senha, mensagem) => {
    expect(validarSenha(senha, ctxSenha)).toBe(mensagem);
  });
  it("aceita uma senha longa e incomum", () => {
    expect(validarSenha("cajueiro-azul-trem-97", ctxSenha)).toBeNull();
  });
  it("a API aplica a política ao criar uma pessoa", async () => {
    const r = await api("POST", "/api/r/usuarios", admin, {
      nome: "Nova",
      email: "nova@exemplo.com",
      perfil: "editor",
      ativo: true,
      senha: "aplb2026itabela",
    });
    expect(r.status).toBe(400);
    expect(r.json.campos.senha).toContain("nome do sindicato");
  });
});

describe("sessões", () => {
  it("trocar a senha encerra as outras sessões e mantém a atual", async () => {
    const outra = await novaSessao(editorId);
    const atual = (await api("GET", `/api/r/usuarios/${editorId}`, admin)).json;
    expect((await api("GET", "/api/auth/eu", outra)).status).toBe(200);
    const troca = await api("PUT", `/api/r/usuarios/${editorId}`, editor, {
      senha: "cajueiro-azul-trem-97",
      atualizado_em: atual.atualizado_em,
    });
    expect(troca.status).toBe(403); // editor não administra usuários
    const ok = await api("PUT", `/api/r/usuarios/${editorId}`, admin, {
      nome: atual.nome,
      email: atual.email,
      perfil: atual.perfil,
      ativo: true,
      senha: "cajueiro-azul-trem-97",
      atualizado_em: atual.atualizado_em,
    });
    expect(ok.status, ok.texto).toBe(200);
    expect((await api("GET", "/api/auth/eu", outra)).status).toBe(401);
    expect((await api("GET", "/api/auth/eu", editor)).status).toBe(401);
    expect((await api("GET", "/api/auth/eu", admin)).status).toBe(200);
  });

  it("o administrador encerra as sessões de um editor; o editor não pode", async () => {
    expect((await api("POST", `/api/r/usuarios/${editorId}/encerrar-sessoes`, editor)).status).toBe(
      403,
    );
    expect((await api("POST", `/api/r/usuarios/${editorId}/encerrar-sessoes`, admin)).status).toBe(
      200,
    );
    expect((await api("GET", "/api/auth/eu", editor)).status).toBe(401);
  });
});

describe("limite de requisições", () => {
  it("a 301ª requisição no minuto recebe 429", async () => {
    const ip = { "CF-Connecting-IP": "203.0.113.9" };
    for (let i = 0; i < 300; i++) {
      const r = await api("GET", "/api/auth/eu", null, undefined, ip);
      if (r.status === 429) throw new Error(`limite atingido cedo demais, na requisição ${i + 1}`);
    }
    expect((await api("GET", "/api/auth/eu", null, undefined, ip)).status).toBe(429);
    expect(
      (await api("GET", "/api/auth/eu", null, undefined, { "CF-Connecting-IP": "203.0.113.10" }))
        .status,
    ).toBe(401);
  }, 30_000);
});

describe("controle de acesso em todas as rotas de conteúdo", () => {
  it.each(NOMES_RECURSOS)("%s: sem sessão 401; perfil errado 403", async (nome) => {
    for (const [m, c] of [
      ["GET", `/api/r/${nome}`],
      ["POST", `/api/r/${nome}`],
      ["PUT", `/api/r/${nome}/1`],
      ["DELETE", `/api/r/${nome}/1`],
    ] as const) {
      expect((await api(m, c, null, m === "GET" ? undefined : {})).status).toBe(401);
    }
    if (RECURSOS[nome].perfil === "admin") {
      expect((await api("GET", `/api/r/${nome}`, editor)).status).toBe(403);
      expect((await api("POST", `/api/r/${nome}`, editor, {})).status).toBe(403);
    }
  });
});

describe("varredura contra XSS", () => {
  it("texto malicioso em qualquer campo não vira código executável no site", async () => {
    const P = `"><img src=x onerror=alert(1)>`;
    const JS = "javascript:alert(1)";
    const rico = `<p>${P}</p><script>alert(1)</script><a href="${JS}">x</a>`;
    const criar = async (recurso: string, corpo: Record<string, unknown>) => {
      const r = await api("POST", `/api/r/${recurso}`, admin, corpo);
      expect([200, 201], `${recurso}: ${r.texto}`).toContain(r.status);
      return r.json;
    };
    const n = await criar("noticias", {
      titulo: P,
      categoria: P,
      resumo: P,
      corpo: rico,
      status: "publicado",
    });
    await criar("eventos", {
      titulo: P,
      data: "2026-12-20",
      hora: "<i onmouseover=1>",
      local: P,
      descricao: P,
      status: "publicado",
    });
    await criar("faq", { pergunta: P, resposta: P });
    await criar("diretoria", { nome: P, cargo: P });
    await criar("escolas", { escola: P, bairro: P, representante: P });
    const pg = await criar("paginas", { titulo: P, corpo: rico });
    await criar("banners", {
      titulo: P,
      etiqueta: P,
      texto: P,
      botao_texto: P,
      botao_link: JS,
      estilo: "grafite",
    });
    await criar("atalhos", { rotulo: P, link: JS, icone: "contato" });
    await criar("menu", { rotulo: P, link: JS });
    const al = await criar("albuns", { titulo: P, data: "2026-12-01" });
    const paginas = [
      "/",
      "/noticias",
      `/noticias/${n.slug}`,
      "/agenda",
      "/duvidas",
      "/diretoria",
      "/estrutura",
      "/galeria",
      `/galeria/${al.slug}`,
      `/institucional/${pg.slug}`,
      "/mapa-do-site",
    ];
    for (const p of paginas) {
      const r = await api("GET", p, null);
      expect(r.status, p).toBe(200);
      expect(r.texto, p).not.toMatch(/<img[^>]*onerror/i);
      expect(r.texto, p).not.toMatch(/<script>\s*alert/i);
      expect(r.texto, p).not.toMatch(/href\s*=\s*["']?javascript:/i);
    }
  }, 30_000);
});

describe("LGPD: retenção, exportação e exclusão", () => {
  const inserir = (email: string, criado: string, tipo = "contato") =>
    env.DB.prepare(
      "INSERT INTO mensagens (tipo, dados, lida, criado_em, atualizado_em) VALUES (?, ?, 0, ?, ?)",
    )
      .bind(
        tipo,
        JSON.stringify({ nome: "Fulana", email, telefone: "73999990000" }),
        criado,
        criado,
      )
      .run();

  it("limparMensagensAntigas remove só as com mais de 12 meses", async () => {
    await inserir("velha@exemplo.com", "2025-12-07T00:00:00.000Z");
    await inserir("nova@exemplo.com", "2025-12-09T00:00:00.000Z");
    const n = await limparMensagensAntigas(env, new Date("2026-12-08T12:00:00.000Z"));
    expect(n).toBe(1);
    const restam = await env.DB.prepare("SELECT dados FROM mensagens").all<{ dados: string }>();
    expect(restam.results.map((r) => JSON.parse(r.dados).email)).toEqual(["nova@exemplo.com"]);
  });

  it("administrador exporta e apaga os dados de uma pessoa pelo e-mail", async () => {
    await inserir("pessoa@exemplo.com", "2026-12-01T00:00:00.000Z");
    await inserir("outra@exemplo.com", "2026-12-01T00:00:00.000Z");
    expect((await api("GET", "/api/lgpd/exportar?email=pessoa@exemplo.com", editor)).status).toBe(
      403,
    );
    const exp = await api("GET", "/api/lgpd/exportar?email=Pessoa@Exemplo.com", admin);
    expect(exp.status).toBe(200);
    expect(exp.json.mensagens).toHaveLength(1);
    const del = await api("POST", "/api/lgpd/excluir", admin, { email: "pessoa@exemplo.com" });
    expect(del.json.apagadas).toBe(1);
    expect(
      (await env.DB.prepare("SELECT COUNT(*) AS n FROM mensagens").first<{ n: number }>())?.n,
    ).toBe(1);
  });

  it("apagar os dados de uma pessoa também apaga as cópias no histórico", async () => {
    const r = await inserir("pessoa@exemplo.com", "2026-12-01T00:00:00.000Z");
    const id = Number(r.meta.last_row_id);
    await api("DELETE", `/api/r/mensagens/${id}`, editor); // a exclusão copia a mensagem para o histórico
    expect(
      (
        await env.DB.prepare(
          "SELECT COUNT(*) AS n FROM historico WHERE tabela = 'mensagens'",
        ).first<{ n: number }>()
      )?.n,
    ).toBeGreaterThan(0);
    await api("POST", "/api/lgpd/excluir", admin, { email: "pessoa@exemplo.com" });
    expect(
      (
        await env.DB.prepare(
          "SELECT COUNT(*) AS n FROM historico WHERE tabela = 'mensagens'",
        ).first<{ n: number }>()
      )?.n,
    ).toBe(0);
  });

  it("a limpeza de 12 meses também apaga o histórico das mensagens vencidas", async () => {
    const r = await inserir("velha@exemplo.com", "2025-01-01T00:00:00.000Z");
    await env.DB.prepare(
      "INSERT INTO historico (tabela, registro_id, dados_anteriores, usuario_id, acao, criado_em) VALUES ('mensagens', ?, '{\"email\":\"velha@exemplo.com\"}', NULL, 'atualizar', '2025-01-02T00:00:00.000Z')",
    )
      .bind(Number(r.meta.last_row_id))
      .run();
    await limparMensagensAntigas(env, new Date("2026-12-08T12:00:00.000Z"));
    expect(
      (
        await env.DB.prepare(
          "SELECT COUNT(*) AS n FROM historico WHERE tabela = 'mensagens'",
        ).first<{ n: number }>()
      )?.n,
    ).toBe(0);
  });

  it("abrir uma mensagem de filiação registra quem abriu", async () => {
    const r = await inserir("socio@exemplo.com", "2026-12-01T00:00:00.000Z", "filiacao");
    const id = Number(r.meta.last_row_id);
    expect((await api("GET", `/api/r/mensagens/${id}`, editor)).status).toBe(200);
    const linhas = await env.DB.prepare(
      "SELECT mensagem_id, usuario_id FROM acessos_mensagens",
    ).all();
    expect(linhas.results).toEqual([{ mensagem_id: id, usuario_id: editorId }]);
  });
});

describe("backup semanal", () => {
  it("grava backups/AAAA-MM-DD.json e mantém só as 12 mais recentes", async () => {
    for (let i = 1; i <= 13; i++) {
      await env.MIDIA.put(`backups/2026-09-${String(i).padStart(2, "0")}.json`, "{}");
    }
    const chave = await exportarBanco(env, new Date("2026-12-14T07:00:00.000Z"));
    expect(chave).toBe("backups/2026-12-14.json");
    const lista = (await env.MIDIA.list({ prefix: "backups/" })).objects.map((o) => o.key).sort();
    expect(lista).toHaveLength(12);
    expect(lista).toContain("backups/2026-12-14.json");
    expect(lista).not.toContain("backups/2026-09-01.json");
    const dump = JSON.parse(await (await env.MIDIA.get(chave))!.text());
    expect(dump.tabelas.usuarios.length).toBeGreaterThan(0);
    expect(dump.tabelas.sessoes).toBeUndefined();
  });
});
