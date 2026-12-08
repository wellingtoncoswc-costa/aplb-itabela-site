import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { criarApp } from "../src/app";
import { createContainer } from "../src/container";
import { RelogioFixo } from "../src/infra/clock";
import type { Mailer } from "../src/infra/mailer";
import type { VerificadorTurnstile } from "../src/infra/turnstile";
import { semear } from "../src/seed/semente";
import { limparBanco } from "./ajuda";

const pendentes: Promise<unknown>[] = [];
const ctx = {
  waitUntil: (p: Promise<unknown>) => void pendentes.push(p),
  passThroughOnException: () => {},
} as unknown as ExecutionContext;

class MailerFalso implements Mailer {
  enviados: Array<{ para: string; assunto: string; texto: string }> = [];
  falhar = false;
  async enviar(m: { para: string; assunto: string; texto: string }): Promise<void> {
    if (this.falhar) throw new Error("serviço de e-mail fora do ar");
    this.enviados.push(m);
  }
}

class TurnstileFalso implements VerificadorTurnstile {
  valido = true;
  recebidos: Array<{ token: string; ip: string }> = [];
  async verificar(token: string, ip: string): Promise<boolean> {
    this.recebidos.push({ token, ip });
    return this.valido;
  }
}

const relogio = new RelogioFixo(new Date("2026-12-08T12:00:00.000Z"));
const mailer = new MailerFalso();
const turnstile = new TurnstileFalso();
const app = criarApp((e, c) => createContainer(e, c, { clock: relogio, mailer, turnstile }));

const contato = {
  tipo: "contato",
  nome: "Maria Souza",
  email: "maria@exemplo.com",
  telefone: "73999990000",
  assunto: "Atendimento jurídico",
  mensagem: "Preciso de orientação sobre meu enquadramento.",
  consentimento: true,
  turnstile: "token-ok",
};

const enviar = async (corpo: unknown, ip = "200.1.1.1") => {
  const resposta = await app.request(
    "/api/publico/mensagens",
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip },
      body: typeof corpo === "string" ? corpo : JSON.stringify(corpo),
    },
    env,
    ctx,
  );
  await Promise.all(pendentes.splice(0)); // o aviso por e-mail roda depois da resposta
  return resposta;
};

const mensagensGravadas = async () =>
  (
    await env.DB.prepare("SELECT tipo, dados, lida FROM mensagens ORDER BY id").all<{
      tipo: string;
      dados: string;
      lida: number;
    }>()
  ).results;

beforeEach(async () => {
  await limparBanco();
  await semear(env.DB);
  relogio.definir(new Date("2026-12-08T12:00:00.000Z"));
  mailer.enviados = [];
  mailer.falhar = false;
  turnstile.valido = true;
  turnstile.recebidos = [];
});

describe("POST /api/publico/mensagens", () => {
  it("grava a mensagem de contato como não lida e avisa por e-mail", async () => {
    const r = await enviar(contato);
    expect(r.status).toBe(201);
    expect(await r.json()).toEqual({ ok: true });

    const [m] = await mensagensGravadas();
    expect(m?.tipo).toBe("contato");
    expect(m?.lida).toBe(0);
    const dados = JSON.parse(m?.dados ?? "{}");
    expect(dados).toMatchObject({
      nome: "Maria Souza",
      email: "maria@exemplo.com",
      assunto: "Atendimento jurídico",
    });
    expect(dados.consentimento_em).toBe("2026-12-08T12:00:00.000Z");
    expect(dados.turnstile).toBeUndefined();

    expect(mailer.enviados).toHaveLength(1);
    expect(mailer.enviados[0]?.para).toBe("contato@aplbitabela.com.br");
    expect(mailer.enviados[0]?.assunto).toContain("Maria Souza");
    expect(mailer.enviados[0]?.texto).not.toContain("73999990000");
    expect(turnstile.recebidos).toEqual([{ token: "token-ok", ip: "200.1.1.1" }]);
  });

  it("grava o pedido de filiação", async () => {
    const r = await enviar({
      tipo: "filiacao",
      nome: "João Lima",
      email: "joao@exemplo.com",
      telefone: "73988880000",
      escola: "Escola Municipal Centro",
      situacao: "Ativo",
      consentimento: true,
      turnstile: "ok",
    });
    expect(r.status).toBe(201);
    expect((await mensagensGravadas())[0]?.tipo).toBe("filiacao");
  });

  it("usa o e-mail de aviso quando ele está configurado", async () => {
    const atual = JSON.parse(
      (
        await env.DB.prepare("SELECT valor FROM config WHERE chave = 'site'").first<{
          valor: string;
        }>()
      )?.valor ?? "{}",
    );
    await env.DB.prepare("UPDATE config SET valor = ? WHERE chave = 'site'")
      .bind(JSON.stringify({ ...atual, email_aviso: "secretaria@exemplo.com" }))
      .run();
    await enviar(contato);
    expect(mailer.enviados[0]?.para).toBe("secretaria@exemplo.com");
  });

  it("não envia e-mail quando não há endereço configurado", async () => {
    await env.DB.prepare("UPDATE config SET valor = '{}' WHERE chave = 'site'").run();
    expect((await enviar(contato)).status).toBe(201);
    expect(mailer.enviados).toHaveLength(0);
  });

  it("guarda a mensagem mesmo se o aviso por e-mail falhar", async () => {
    mailer.falhar = true;
    expect((await enviar(contato)).status).toBe(201);
    expect(await mensagensGravadas()).toHaveLength(1);
  });

  it("recusa quando o Turnstile não confirma", async () => {
    turnstile.valido = false;
    const r = await enviar(contato);
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({
      erro: "Não conseguimos confirmar que você não é um robô. Tente de novo.",
    });
    expect(await mensagensGravadas()).toHaveLength(0);
  });

  it("recusa sem consentimento, com a mensagem do formulário", async () => {
    const r = await enviar({ ...contato, consentimento: false });
    expect(r.status).toBe(400);
    expect((await r.json<{ erro: string }>()).erro).toBe("É preciso concordar com o uso dos dados");
  });

  it("recusa filiação sem escola", async () => {
    const r = await enviar({ ...contato, tipo: "filiacao", assunto: "", mensagem: "" });
    expect(r.status).toBe(400);
    expect((await r.json<{ erro: string }>()).erro).toBe("Escolha a escola onde trabalha");
  });

  it("recusa corpo que não é JSON", async () => {
    const r = await enviar("isso não é json");
    expect(r.status).toBe(400);
    expect((await r.json<{ erro: string }>()).erro).toBe(
      "Não entendemos o envio. Recarregue a página e tente de novo.",
    );
  });

  it("limita a 5 envios por IP em 10 minutos", async () => {
    for (let i = 0; i < 5; i++) expect((await enviar(contato)).status).toBe(201);
    const sexto = await enviar(contato);
    expect(sexto.status).toBe(429);
    expect(await sexto.json()).toEqual({ erro: "Muitos envios seguidos. Aguarde alguns minutos." });
    expect((await enviar(contato, "200.2.2.2")).status).toBe(201);
  });

  it("libera o IP depois de 10 minutos", async () => {
    for (let i = 0; i < 5; i++) await enviar(contato);
    relogio.avancar(10 * 60 * 1000 + 1);
    expect((await enviar(contato)).status).toBe(201);
  });
});
