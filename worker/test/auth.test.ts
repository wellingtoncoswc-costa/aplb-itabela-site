import { env } from "cloudflare:workers";
import { Hono } from "hono";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { criarApp } from "../src/app";
import { createContainer } from "../src/container";
import type { Env } from "../src/env";
import { RelogioFixo } from "../src/infra/clock";
import { conferirSenha, hashSenha } from "../src/infra/senha";
import {
  exigirCsrf,
  exigirPerfil,
  exigirSessao,
  injetarContainer,
  tratarErro,
} from "../src/http/middlewares";
import type { AppEnv } from "../src/http/tipos";
import { limparBanco } from "./ajuda";

const ctx = {
  waitUntil: () => {},
  passThroughOnException: () => {},
} as unknown as ExecutionContext;
const relogio = new RelogioFixo(new Date("2026-12-08T12:00:00.000Z"));
const fabrica = (e: Env, c: ExecutionContext) => createContainer(e, c, { clock: relogio });
const app = criarApp(fabrica);

const SENHA = "uma-senha-bem-longa-2026";
let HASH = "";

beforeAll(async () => {
  HASH = await hashSenha(SENHA);
});

async function criarUsuario(email: string, perfil: "admin" | "editor" = "editor", ativo = 1) {
  const agora = relogio.agora().toISOString();
  const r = await env.DB.prepare(
    "INSERT INTO usuarios (nome, email, senha_hash, perfil, ativo, criado_em, atualizado_em) VALUES (?, ?, ?, ?, ?, ?, ?)",
  )
    .bind(`Pessoa ${email}`, email, HASH, perfil, ativo, agora, agora)
    .run();
  return Number(r.meta.last_row_id);
}

const entrar = (
  email: string,
  senha: string,
  ip = "200.1.1.1",
  cabecalhos: Record<string, string> = {},
) =>
  app.request(
    "/api/auth/entrar",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "painel",
        "CF-Connecting-IP": ip,
        ...cabecalhos,
      },
      body: JSON.stringify({ email, senha }),
    },
    env,
    ctx,
  );

const tokenDe = (r: Response) =>
  /sessao=([^;]+)/.exec(r.headers.get("set-cookie") ?? "")?.[1] ?? "";
const comSessao = (token: string, init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { ...(init.headers as Record<string, string>), Cookie: `sessao=${token}` },
});
const eu = (token: string) => app.request("/api/auth/eu", comSessao(token), env, ctx);

beforeEach(async () => {
  await limparBanco();
  relogio.definir(new Date("2026-12-08T12:00:00.000Z"));
});

describe("senhas", () => {
  it("gera hash no formato pbkdf2$100000$salt$hash e confere", async () => {
    expect(HASH).toMatch(/^pbkdf2\$100000\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    expect(await conferirSenha(SENHA, HASH)).toBe(true);
    expect(await conferirSenha("outra-senha-qualquer", HASH)).toBe(false);
  });

  it("usa um salt diferente a cada hash", async () => {
    expect(await hashSenha(SENHA)).not.toBe(HASH);
  });

  it("recusa hash malformado sem lançar erro", async () => {
    for (const ruim of ["", "texto", "pbkdf2$abc$x$y", "md5$1$a$b", "pbkdf2$100000$só-dois"]) {
      expect(await conferirSenha(SENHA, ruim)).toBe(false);
    }
  });
});

describe("entrar", () => {
  it("abre a sessão com cookie seguro e devolve os dados da pessoa sem a senha", async () => {
    const id = await criarUsuario("ana@exemplo.com", "admin");
    const r = await entrar("Ana@Exemplo.com ", SENHA);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({
      id,
      nome: "Pessoa ana@exemplo.com",
      email: "ana@exemplo.com",
      perfil: "admin",
    });
    const cookie = r.headers.get("set-cookie") ?? "";
    expect(cookie).toMatch(/^sessao=[A-Za-z0-9_-]{40,}/);
    for (const parte of ["HttpOnly", "Secure", "SameSite=Lax", "Max-Age=604800", "Path=/"]) {
      expect(cookie).toContain(parte);
    }
  });

  it("guarda só o hash do token da sessão no banco", async () => {
    await criarUsuario("ana@exemplo.com");
    const token = tokenDe(await entrar("ana@exemplo.com", SENHA));
    const linhas = (await env.DB.prepare("SELECT id FROM sessoes").all<{ id: string }>()).results;
    expect(linhas).toHaveLength(1);
    expect(linhas[0]?.id).not.toBe(token);
    expect(linhas[0]?.id).toMatch(/^[0-9a-f]{64}$/);
  });

  it("recusa senha errada e e-mail desconhecido com a mesma mensagem", async () => {
    await criarUsuario("ana@exemplo.com");
    for (const [email, senha] of [
      ["ana@exemplo.com", "errada-errada-1"],
      ["ninguem@exemplo.com", SENHA],
    ]) {
      const r = await entrar(email ?? "", senha ?? "");
      expect(r.status).toBe(401);
      expect(await r.json()).toEqual({ erro: "E-mail ou senha incorretos" });
    }
  });

  it("recusa pessoa desativada", async () => {
    await criarUsuario("inativa@exemplo.com", "editor", 0);
    expect((await entrar("inativa@exemplo.com", SENHA)).status).toBe(401);
  });

  it("bloqueia por 15 minutos depois de 5 erros, mesmo com a senha certa", async () => {
    await criarUsuario("ana@exemplo.com");
    for (let i = 0; i < 5; i++)
      expect((await entrar("ana@exemplo.com", "errada-errada-1")).status).toBe(401);
    const sexta = await entrar("ana@exemplo.com", SENHA);
    expect(sexta.status).toBe(429);
    expect(await sexta.json()).toEqual({ erro: "Muitas tentativas. Tente de novo em 15 minutos." });
    relogio.avancar(15 * 60 * 1000 + 1);
    expect((await entrar("ana@exemplo.com", SENHA)).status).toBe(200);
  });

  it("o bloqueio de um e-mail não afeta outro", async () => {
    await criarUsuario("ana@exemplo.com");
    await criarUsuario("beto@exemplo.com");
    for (let i = 0; i < 5; i++) await entrar("ana@exemplo.com", "errada-errada-1", `10.0.0.${i}`);
    expect((await entrar("beto@exemplo.com", SENHA, "10.9.9.9")).status).toBe(200);
  });

  it("limita também por IP, mesmo trocando de e-mail", async () => {
    for (let i = 0; i < 20; i++) await entrar(`alvo${i}@exemplo.com`, "errada-errada-1", "9.9.9.9");
    const r = await entrar("alvo99@exemplo.com", "errada-errada-1", "9.9.9.9");
    expect(r.status).toBe(429);
  });

  it("zera as tentativas do e-mail depois de um acerto", async () => {
    await criarUsuario("ana@exemplo.com");
    for (let i = 0; i < 4; i++) await entrar("ana@exemplo.com", "errada-errada-1");
    expect((await entrar("ana@exemplo.com", SENHA)).status).toBe(200);
    for (let i = 0; i < 4; i++)
      expect((await entrar("ana@exemplo.com", "errada-errada-1")).status).toBe(401);
  });

  it("recusa pedido sem o cabeçalho de segurança", async () => {
    const r = await app.request(
      "/api/auth/entrar",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" },
      env,
      ctx,
    );
    expect(r.status).toBe(403);
  });

  it("recusa corpo sem e-mail ou senha", async () => {
    const r = await entrar("", "");
    expect(r.status).toBe(400);
    expect((await r.json<{ erro: string }>()).erro).toBe("Digite seu e-mail e sua senha");
  });
});

describe("sessão", () => {
  it("devolve a pessoa logada em /api/auth/eu", async () => {
    await criarUsuario("ana@exemplo.com");
    const token = tokenDe(await entrar("ana@exemplo.com", SENHA));
    const r = await eu(token);
    expect(r.status).toBe(200);
    expect((await r.json<{ email: string }>()).email).toBe("ana@exemplo.com");
  });

  it("pede login quando não há cookie ou o token é inválido", async () => {
    const sem = await app.request("/api/auth/eu", {}, env, ctx);
    expect(sem.status).toBe(401);
    expect(await sem.json()).toEqual({ erro: "Entre com seu e-mail e senha para continuar." });
    expect((await eu("token-inventado")).status).toBe(401);
  });

  it("expira depois de 7 dias", async () => {
    await criarUsuario("ana@exemplo.com");
    const token = tokenDe(await entrar("ana@exemplo.com", SENHA));
    relogio.avancar(7 * 24 * 3600 * 1000 - 1000);
    expect((await eu(token)).status).toBe(200);
    relogio.avancar(2000);
    expect((await eu(token)).status).toBe(401);
  });

  it("encerra ao sair e limpa o cookie", async () => {
    await criarUsuario("ana@exemplo.com");
    const token = tokenDe(await entrar("ana@exemplo.com", SENHA));
    const r = await app.request(
      "/api/auth/sair",
      comSessao(token, { method: "POST", headers: { "X-Requested-With": "painel" } }),
      env,
      ctx,
    );
    expect(r.status).toBe(200);
    expect(r.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await eu(token)).status).toBe(401);
  });

  it("deixa de valer quando a pessoa é desativada", async () => {
    const id = await criarUsuario("ana@exemplo.com");
    const token = tokenDe(await entrar("ana@exemplo.com", SENHA));
    await env.DB.prepare("UPDATE usuarios SET ativo = 0 WHERE id = ?").bind(id).run();
    expect((await eu(token)).status).toBe(401);
  });
});

describe("middlewares de proteção", () => {
  const mini = new Hono<AppEnv>();
  mini.onError(tratarErro);
  mini.use("*", injetarContainer(fabrica));
  mini.use("*", exigirCsrf);
  mini.get("/api/area", exigirSessao, (c) => c.json({ ok: true }));
  mini.get("/api/admin", exigirSessao, exigirPerfil("admin"), (c) => c.json({ ok: true }));
  mini.post("/api/escrever", exigirSessao, (c) => c.json({ ok: true }));
  const pedir = (caminho: string, token: string, init: RequestInit = {}) =>
    mini.request(caminho, comSessao(token, init), env, ctx);

  it("deixa o editor na área comum e barra na área do administrador", async () => {
    await criarUsuario("editor@exemplo.com", "editor");
    const token = tokenDe(await entrar("editor@exemplo.com", SENHA));
    expect((await pedir("/api/area", token)).status).toBe(200);
    const r = await pedir("/api/admin", token);
    expect(r.status).toBe(403);
    expect(await r.json()).toEqual({ erro: "Seu perfil não permite esta ação" });
  });

  it("deixa o administrador entrar na área do administrador", async () => {
    await criarUsuario("admin@exemplo.com", "admin");
    const token = tokenDe(await entrar("admin@exemplo.com", SENHA));
    expect((await pedir("/api/admin", token)).status).toBe(200);
  });

  it("exige o cabeçalho X-Requested-With em métodos de escrita", async () => {
    await criarUsuario("editor@exemplo.com");
    const token = tokenDe(await entrar("editor@exemplo.com", SENHA));
    expect((await pedir("/api/escrever", token, { method: "POST" })).status).toBe(403);
    expect(
      (
        await pedir("/api/escrever", token, {
          method: "POST",
          headers: { "X-Requested-With": "painel" },
        })
      ).status,
    ).toBe(200);
    expect((await pedir("/api/area", token)).status).toBe(200); // leitura não precisa do cabeçalho
  });
});
