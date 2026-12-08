import { createContext, useContext } from "react";
import { Navigate, Outlet } from "react-router";
import { ErroApi } from "./api/cliente";
import { type Usuario, useUsuario } from "./api/hooks";
import { Botao } from "./ui/Botao";

const ContextoUsuario = createContext<Usuario | null>(null);

/** A pessoa que está com a sessão aberta. Só existe dentro das telas protegidas. */
export function useUsuarioLogado(): Usuario {
  const usuario = useContext(ContextoUsuario);
  if (!usuario) throw new Error("useUsuarioLogado só funciona dentro de <Protegida>");
  return usuario;
}

/** Guarda das telas do painel: sem sessão, vai para o login. */
export function Protegida() {
  const { data, error, isPending, refetch } = useUsuario();
  if (isPending) {
    return (
      <p role="status" className="grid min-h-screen place-items-center text-lg text-suave">
        Abrindo o painel…
      </p>
    );
  }
  if (error instanceof ErroApi && error.status === 401) return <Navigate to="/entrar" replace />;
  if (error || !data) {
    return (
      <div className="grid min-h-screen place-items-center p-6">
        <div className="max-w-sm space-y-4 text-center">
          <p role="alert" className="text-lg">
            {error instanceof ErroApi ? error.mensagem : "Não foi possível abrir o painel."}
          </p>
          <Botao onClick={() => refetch()}>Tentar de novo</Botao>
        </div>
      </div>
    );
  }
  return (
    <ContextoUsuario value={data}>
      <Outlet />
    </ContextoUsuario>
  );
}

/** Telas só de administrador: o editor volta ao início (e o menu nem mostra o atalho). */
export function SoAdministrador({ children }: { children: React.ReactNode }) {
  return useUsuarioLogado().perfil === "admin" ? children : <Navigate to="/" replace />;
}
