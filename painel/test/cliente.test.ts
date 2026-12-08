import { afterEach, describe, expect, it, vi } from "vitest";
import { ErroApi, api } from "../src/api/cliente";

afterEach(() => vi.unstubAllGlobals());

const responder = (status: number, corpo: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(corpo), { status })),
  );

describe("api()", () => {
  it("devolve o JSON e envia o cabeçalho X-Requested-With", async () => {
    responder(200, { id: 1 });
    expect(await api("POST", "/api/r/faq", { a: 1 })).toEqual({ id: 1 });
    const init = vi.mocked(fetch).mock.calls[0]![1]!;
    expect(new Headers(init.headers).get("X-Requested-With")).toBe("painel");
    expect(init.body).toBe('{"a":1}');
  });

  it("lança ErroApi com status, mensagem e campos", async () => {
    responder(400, { erro: "Coloque um título", campos: { titulo: "Coloque um título" } });
    const erro = (await api("POST", "/api/r/noticias", {}).catch((e: unknown) => e)) as ErroApi;
    expect(erro).toBeInstanceOf(ErroApi);
    expect(erro).toMatchObject({
      status: 400,
      mensagem: "Coloque um título",
      campos: { titulo: "Coloque um título" },
    });
  });

  it("dispara sessao-expirada em 401, menos no próprio login", async () => {
    const ouvinte = vi.fn();
    window.addEventListener("sessao-expirada", ouvinte);
    responder(401, { erro: "Entre" });
    await api("GET", "/api/r/noticias").catch(() => {});
    expect(ouvinte).toHaveBeenCalledTimes(1);
    await api("POST", "/api/auth/entrar", {}).catch(() => {});
    await api("GET", "/api/auth/eu").catch(() => {});
    expect(ouvinte).toHaveBeenCalledTimes(1);
    window.removeEventListener("sessao-expirada", ouvinte);
  });

  it("explica a falha de conexão em português", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))),
    );
    const erro = (await api("GET", "/api/r/faq").catch((e: unknown) => e)) as ErroApi;
    expect(erro).toMatchObject({ status: 0 });
    expect(erro.mensagem).toBe(
      "Não foi possível falar com o servidor. Confira a internet e tente de novo.",
    );
  });

  it("não envia Content-Type ao mandar arquivo (FormData)", async () => {
    responder(201, { id: 3 });
    const form = new FormData();
    form.set("arquivo", new File(["x"], "a.jpg"));
    await api("POST", "/api/midias", form);
    const init = vi.mocked(fetch).mock.calls[0]![1]!;
    expect(new Headers(init.headers).has("Content-Type")).toBe(false);
    expect(init.body).toBe(form);
  });
});
