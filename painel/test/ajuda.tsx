import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { MotionConfig } from "motion/react";
import type { ReactElement } from "react";
import { MemoryRouter, useLocation } from "react-router";
import { vi } from "vitest";
import { App } from "../src/App";
import { ToastProvider } from "../src/ui/Toast";

type Resposta = { status?: number; corpo?: unknown };
type Rotas = Record<string, Resposta | (() => Resposta)>;

/** Troca o `fetch` por respostas combinadas ("MÉTODO /caminho"). Devolve a lista de pedidos feitos. */
export function simularApi(rotas: Rotas) {
  const pedidos: Array<{ metodo: string; caminho: string; corpo: unknown; cabecalhos: Headers }> =
    [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entrada: RequestInfo | URL, init?: RequestInit) => {
      const metodo = (init?.method ?? "GET").toUpperCase();
      const caminho = new URL(String(entrada), "http://localhost").pathname;
      pedidos.push({
        metodo,
        caminho,
        corpo: typeof init?.body === "string" ? JSON.parse(init.body) : init?.body,
        cabecalhos: new Headers(init?.headers),
      });
      const regra = rotas[`${metodo} ${caminho}`];
      const r = typeof regra === "function" ? regra() : regra;
      if (!r) return new Response(JSON.stringify({ erro: "Não encontrado" }), { status: 404 });
      return new Response(JSON.stringify(r.corpo ?? {}), {
        status: r.status ?? 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
  return pedidos;
}

export function Caminho() {
  const { pathname } = useLocation();
  return <output data-testid="caminho">{pathname}</output>;
}

export function renderizar(ui: ReactElement = <App />, inicial = "/entrar") {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={cliente}>
      <MotionConfig reducedMotion="always">
        <MemoryRouter initialEntries={[inicial]}>
          <ToastProvider>
            {ui}
            <Caminho />
          </ToastProvider>
        </MemoryRouter>
      </MotionConfig>
    </QueryClientProvider>,
  );
}
