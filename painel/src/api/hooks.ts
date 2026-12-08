import type { Perfil } from "@aplb/shared/schemas";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./cliente";

export type Usuario = { id: number; nome: string; email: string; perfil: Perfil };

export const chaves = {
  eu: ["eu"] as const,
  previa: ["previa", "dados"] as const,
  midias: ["midias"] as const,
  lixeira: ["lixeira"] as const,
  mensagens: ["recurso", "mensagens"] as const,
  resumo: ["painel", "resumo"] as const,
  lista: (recurso: string) => ["recurso", recurso, "lista"] as const,
  recurso: (recurso: string) => ["recurso", recurso] as const,
};

/** Quem está com a sessão aberta (falha com 401 quando ninguém entrou). */
export function useUsuario() {
  return useQuery({
    queryKey: chaves.eu,
    queryFn: () => api<Usuario>("GET", "/api/auth/eu"),
    retry: false,
    staleTime: 5 * 60_000,
  });
}

export function useEntrar() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (dados: { email: string; senha: string }) =>
      api<Usuario>("POST", "/api/auth/entrar", dados),
    onSuccess: (usuario) => cliente.setQueryData(chaves.eu, usuario),
  });
}

export function useSair() {
  return useMutation({ mutationFn: () => api("POST", "/api/auth/sair") });
}
