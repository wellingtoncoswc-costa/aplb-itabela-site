import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { Route, Routes, useNavigate } from "react-router";
import { EVENTO_SESSAO_EXPIRADA } from "./api/cliente";
import { Casca } from "./Casca";
import { Login } from "./modulos/login/Login";
import { rotasDosModulos } from "./rotas";
import { Protegida } from "./sessao";

export function App() {
  const navigate = useNavigate();
  const cliente = useQueryClient();

  // Qualquer chamada que volte 401 avisa aqui: limpamos os dados da tela e levamos ao login.
  useEffect(() => {
    const aoExpirar = () => {
      cliente.clear();
      navigate("/entrar", { replace: true, state: { expirou: true } });
    };
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
  }, [cliente, navigate]);

  return (
    <Routes>
      <Route path="/entrar" element={<Login />} />
      <Route element={<Protegida />}>
        <Route element={<Casca />}>{rotasDosModulos()}</Route>
      </Route>
    </Routes>
  );
}
