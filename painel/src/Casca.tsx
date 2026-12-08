import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { useSair } from "./api/hooks";
import { MODULOS } from "./rotas";
import { useUsuarioLogado } from "./sessao";
import { TransicaoDePagina } from "./ui/Animacoes";
import { Botao } from "./ui/Botao";
import { Icone } from "./ui/Icone";

/** Estrutura fixa do painel: barra lateral com os módulos, topo com a pessoa e o atalho para o site. */
export function Casca() {
  const usuario = useUsuarioLogado();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const cliente = useQueryClient();
  const sair = useSair();
  const [menuAberto, setMenuAberto] = useState(false);
  const modulos = MODULOS.filter((m) => !m.admin || usuario.perfil === "admin");

  const aoSair = () =>
    sair.mutate(undefined, {
      onSettled: () => {
        cliente.clear();
        navigate("/entrar", { replace: true });
      },
    });

  return (
    <div className="min-h-screen md:grid md:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-sol focus:px-3 focus:py-2"
      >
        Pular para o conteúdo
      </a>

      <aside
        aria-label="Assuntos do painel"
        className={`fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-grafite text-white transition-transform md:static md:translate-x-0 ${
          menuAberto ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <img
            src="/assets/logo-aplb.png"
            alt="APLB Sindicato"
            className="h-9 w-auto rounded bg-white p-1"
          />
          <span className="font-titulo text-xl leading-tight">
            Núcleo Itabela
            <small className="block font-sans text-xs font-normal text-white/60">
              Painel do site
            </small>
          </span>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {modulos.map((m) => (
            <NavLink
              key={m.caminho}
              to={m.caminho}
              end={m.caminho === "/"}
              onClick={() => setMenuAberto(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md border-l-4 px-3 py-2 transition-colors ${
                  isActive
                    ? "border-sol bg-white/10 font-semibold"
                    : "border-transparent text-white/80 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <Icone nome={m.icone} />
              {m.rotulo}
            </NavLink>
          ))}
        </nav>
      </aside>
      {menuAberto && (
        <button
          type="button"
          aria-label="Fechar menu"
          className="fixed inset-0 z-20 bg-grafite/50 md:hidden"
          onClick={() => setMenuAberto(false)}
        />
      )}

      <div className="flex min-w-0 flex-col">
        <header className="flex items-center gap-3 border-b border-linha bg-white px-4 py-3">
          <button
            type="button"
            aria-label="Abrir menu"
            aria-expanded={menuAberto}
            onClick={() => setMenuAberto(true)}
            className="rounded-md p-2 hover:bg-linha md:hidden"
          >
            <Icone nome="menu" />
          </button>
          <a
            href="/"
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-2 rounded-md border border-linha px-3 py-2 font-semibold hover:border-grafite-2"
          >
            <Icone nome="externo" className="size-4" />
            Ver site
          </a>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-right leading-tight">
              <span className="block font-semibold">{usuario.nome}</span>
              <span className="block text-sm text-suave">
                {usuario.perfil === "admin" ? "Administrador" : "Editor"}
              </span>
            </span>
            <Botao variante="secundario" onClick={aoSair} carregando={sair.isPending}>
              <Icone nome="sair" className="size-4" />
              Sair
            </Botao>
          </div>
        </header>
        <main id="conteudo" className="flex-1 p-4 md:p-8">
          <TransicaoDePagina chave={pathname}>
            <Outlet />
          </TransicaoDePagina>
        </main>
      </div>
    </div>
  );
}
