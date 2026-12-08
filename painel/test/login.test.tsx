import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderizar, simularApi } from "./ajuda";

const ADMIN = { id: 1, nome: "Maria da Silva", email: "maria@exemplo.com", perfil: "admin" };

afterEach(() => vi.unstubAllGlobals());

describe("login", () => {
  it("avisa em português quando e-mail e senha estão vazios, sem chamar a API", async () => {
    const pedidos = simularApi({});
    renderizar();
    await userEvent.click(await screen.findByRole("button", { name: "Entrar" }));
    expect(await screen.findByText("Digite seu e-mail")).toBeInTheDocument();
    expect(screen.getByText("Digite sua senha")).toBeInTheDocument();
    expect(pedidos.filter((p) => p.caminho === "/api/auth/entrar")).toHaveLength(0);
  });

  it("mostra a mensagem da API quando o login é recusado", async () => {
    simularApi({
      "GET /api/auth/eu": {
        status: 401,
        corpo: { erro: "Entre com seu e-mail e senha para continuar." },
      },
      "POST /api/auth/entrar": { status: 401, corpo: { erro: "E-mail ou senha incorretos." } },
    });
    renderizar();
    await userEvent.type(await screen.findByLabelText("E-mail"), "maria@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha-errada");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos.");
    expect(screen.getByTestId("caminho")).toHaveTextContent("/entrar");
  });

  it("entra, envia o cabeçalho de segurança e vai para o início do painel", async () => {
    const pedidos = simularApi({
      "GET /api/auth/eu": {
        status: 401,
        corpo: { erro: "Entre com seu e-mail e senha para continuar." },
      },
      "POST /api/auth/entrar": { corpo: ADMIN },
    });
    renderizar();
    await userEvent.type(await screen.findByLabelText("E-mail"), "maria@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "uma-senha-bem-longa-2026");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    await waitFor(() => expect(screen.getByTestId("caminho")).toHaveTextContent(/^\/$/));
    expect(await screen.findByText("Maria da Silva")).toBeInTheDocument();
    const login = pedidos.find((p) => p.caminho === "/api/auth/entrar");
    expect(login?.cabecalhos.get("X-Requested-With")).toBe("painel");
    expect(login?.corpo).toEqual({ email: "maria@exemplo.com", senha: "uma-senha-bem-longa-2026" });
  });

  it("manda para o login quem abre o painel sem sessão", async () => {
    simularApi({
      "GET /api/auth/eu": {
        status: 401,
        corpo: { erro: "Entre com seu e-mail e senha para continuar." },
      },
    });
    renderizar(undefined, "/noticias");
    await waitFor(() => expect(screen.getByTestId("caminho")).toHaveTextContent("/entrar"));
  });

  it("pula o login quando já há sessão", async () => {
    simularApi({ "GET /api/auth/eu": { corpo: ADMIN } });
    renderizar();
    await waitFor(() => expect(screen.getByTestId("caminho")).toHaveTextContent(/^\/$/));
  });
});

describe("casca", () => {
  it("mostra o nome da pessoa, o botão Ver site e só os módulos permitidos ao editor", async () => {
    simularApi({
      "GET /api/auth/eu": { corpo: { ...ADMIN, perfil: "editor", nome: "Pedro Editor" } },
    });
    renderizar(undefined, "/");
    expect(await screen.findByText("Pedro Editor")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver site" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Notícias" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Usuários" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Configurações" })).not.toBeInTheDocument();
  });

  it("o administrador vê Usuários, Menu e Configurações", async () => {
    simularApi({ "GET /api/auth/eu": { corpo: ADMIN } });
    renderizar(undefined, "/");
    for (const nome of ["Usuários", "Menu", "Configurações"]) {
      expect(await screen.findByRole("link", { name: nome })).toBeInTheDocument();
    }
  });

  it("sair volta para o login", async () => {
    let entrou = true;
    simularApi({
      "GET /api/auth/eu": () =>
        entrou ? { corpo: ADMIN } : { status: 401, corpo: { erro: "Entre." } },
      "POST /api/auth/sair": () => {
        entrou = false;
        return { corpo: { ok: true } };
      },
    });
    renderizar(undefined, "/");
    await userEvent.click(await screen.findByRole("button", { name: "Sair" }));
    await waitFor(() => expect(screen.getByTestId("caminho")).toHaveTextContent("/entrar"));
  });

  it("volta ao login com aviso quando a sessão expira no meio do uso", async () => {
    let entrou = true;
    simularApi({
      "GET /api/auth/eu": () =>
        entrou ? { corpo: ADMIN } : { status: 401, corpo: { erro: "Entre." } },
    });
    renderizar(undefined, "/");
    await screen.findByText("Maria da Silva");
    entrou = false;
    window.dispatchEvent(new Event("sessao-expirada"));
    await waitFor(() => expect(screen.getByTestId("caminho")).toHaveTextContent("/entrar"));
    expect(
      await screen.findByText("Sua sessão terminou. Entre de novo para continuar."),
    ).toBeInTheDocument();
  });
});
