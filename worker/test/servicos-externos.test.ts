import { describe, expect, it } from "vitest";
import { ResendMailer } from "../src/infra/mailer";
import { TurnstileCloudflare } from "../src/infra/turnstile";

type Chamada = { url: string; init: RequestInit };
const fetchFalso = (resposta: Response, chamadas: Chamada[]): typeof fetch =>
  (async (url: string | URL | Request, init?: RequestInit) => {
    chamadas.push({ url: String(url), init: init ?? {} });
    return resposta.clone();
  }) as typeof fetch;

describe("ResendMailer", () => {
  it("envia pela API do Resend com a chave no cabeçalho", async () => {
    const chamadas: Chamada[] = [];
    const mailer = new ResendMailer(
      "re_chave",
      "APLB Itabela <aviso@aplbitabela.com.br>",
      fetchFalso(Response.json({ id: "1" }), chamadas),
    );
    await mailer.enviar({ para: "a@b.com", assunto: "Assunto", texto: "Texto" });
    expect(chamadas[0]?.url).toBe("https://api.resend.com/emails");
    expect((chamadas[0]?.init.headers as Record<string, string>)["Authorization"]).toBe(
      "Bearer re_chave",
    );
    expect(JSON.parse(String(chamadas[0]?.init.body))).toEqual({
      from: "APLB Itabela <aviso@aplbitabela.com.br>",
      to: ["a@b.com"],
      subject: "Assunto",
      text: "Texto",
    });
  });

  it("falha com mensagem clara quando o Resend recusa", async () => {
    const mailer = new ResendMailer(
      "re_chave",
      "x@y.com",
      fetchFalso(new Response("erro", { status: 422 }), []),
    );
    await expect(mailer.enviar({ para: "a@b.com", assunto: "A", texto: "T" })).rejects.toThrow(
      "Resend recusou o envio (422)",
    );
  });
});

describe("TurnstileCloudflare", () => {
  it("confirma quando a Cloudflare responde success", async () => {
    const chamadas: Chamada[] = [];
    const v = new TurnstileCloudflare(
      "segredo",
      fetchFalso(Response.json({ success: true }), chamadas),
    );
    expect(await v.verificar("token", "1.2.3.4")).toBe(true);
    expect(chamadas[0]?.url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    const corpo = chamadas[0]?.init.body as FormData;
    expect(corpo.get("secret")).toBe("segredo");
    expect(corpo.get("response")).toBe("token");
    expect(corpo.get("remoteip")).toBe("1.2.3.4");
  });

  it("recusa token inválido, resposta ruim e token vazio", async () => {
    expect(
      await new TurnstileCloudflare(
        "s",
        fetchFalso(Response.json({ success: false }), []),
      ).verificar("t", "ip"),
    ).toBe(false);
    expect(
      await new TurnstileCloudflare(
        "s",
        fetchFalso(new Response("x", { status: 500 }), []),
      ).verificar("t", "ip"),
    ).toBe(false);
    expect(
      await new TurnstileCloudflare(
        "s",
        fetchFalso(Response.json({ success: true }), []),
      ).verificar("", "ip"),
    ).toBe(false);
  });
});
