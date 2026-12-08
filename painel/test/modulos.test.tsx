import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App";
import { renderizar, simularApi } from "./ajuda";

const EDITOR = { id: 2, nome: "João Souza", email: "joao@exemplo.com", perfil: "editor" };
const ADMIN = { id: 1, nome: "Maria da Silva", email: "maria@exemplo.com", perfil: "admin" };
const RESUMO = { mensagensNaoLidas: 3, noticiasRascunho: 1, proximosEventos: 2 };

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("módulos do painel", () => {
  it("editor não vê Usuários, Menu nem Configurações na barra lateral; admin vê", async () => {
    simularApi({
      "GET /api/auth/eu": { corpo: EDITOR },
      "GET /api/painel/resumo": { corpo: RESUMO },
    });
    const { unmount } = renderizar(<App />, "/");
    const barra = await screen.findByRole("navigation");
    expect(within(barra).getByRole("link", { name: /Notícias/ })).toBeInTheDocument();
    for (const nome of ["Usuários", "Menu", "Configurações"]) {
      expect(within(barra).queryByRole("link", { name: nome })).not.toBeInTheDocument();
    }
    unmount();
    simularApi({
      "GET /api/auth/eu": { corpo: ADMIN },
      "GET /api/painel/resumo": { corpo: RESUMO },
    });
    renderizar(<App />, "/");
    const barraAdmin = await screen.findByRole("navigation");
    for (const nome of ["Usuários", "Menu", "Configurações"]) {
      expect(within(barraAdmin).getByRole("link", { name: nome })).toBeInTheDocument();
    }
  });

  it("início mostra quantas mensagens novas existem", async () => {
    simularApi({
      "GET /api/auth/eu": { corpo: EDITOR },
      "GET /api/painel/resumo": { corpo: RESUMO },
    });
    renderizar(<App />, "/");
    expect(
      await screen.findByRole("link", { name: /Ver mensagens \(3 novas\)/ }),
    ).toBeInTheDocument();
  });

  it("restaurar da lixeira tira o item da lista e avisa", async () => {
    let restaurado = false;
    simularApi({
      "GET /api/auth/eu": { corpo: EDITOR },
      "GET /api/lixeira": () => ({
        corpo: {
          itens: restaurado
            ? []
            : [
                {
                  recurso: "noticias",
                  id: 5,
                  titulo: "Notícia apagada",
                  excluido_em: "2026-12-01T10:00:00.000Z",
                },
              ],
        },
      }),
      "POST /api/r/noticias/5/restaurar": () => {
        restaurado = true;
        return { corpo: { id: 5 } };
      },
    });
    renderizar(<App />, "/lixeira");
    expect(await screen.findByText("Notícia apagada")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Restaurar" }));
    expect(await screen.findByText("Restaurado")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Notícia apagada")).not.toBeInTheDocument());
  });

  it("publicar notícia mostra o aviso 'Notícia publicada' com Desfazer", async () => {
    const pedidos = simularApi({
      "GET /api/auth/eu": { corpo: EDITOR },
      "GET /api/r/noticias": { corpo: [] },
      "POST /api/r/noticias": {
        status: 201,
        corpo: { id: 9, status: "publicado", titulo: "Assembleia", atualizado_em: "x" },
      },
      "DELETE /api/r/noticias/9": { corpo: { ok: true } },
    });
    renderizar(<App />, "/noticias");
    await userEvent.click(await screen.findByRole("button", { name: /Novo item: notícia/ }));
    await userEvent.type(await screen.findByLabelText("Título"), "Assembleia");
    await userEvent.type(screen.getByLabelText("Categoria"), "Geral");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(await screen.findByText("Notícia publicada")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() =>
      expect(pedidos.some((p) => p.metodo === "DELETE" && p.caminho === "/api/r/noticias/9")).toBe(
        true,
      ),
    );
  });
});
