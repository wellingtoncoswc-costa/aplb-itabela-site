import type { NomeRecurso } from "@aplb/shared/schemas";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./cliente";
import { chaves } from "./hooks";

/** Um item como o servidor entrega: campos do tipo mais os de sistema. */
export type Registro = {
  id: number;
  atualizado_em: string;
  [campo: string]: unknown;
};

export function useLista(recurso: NomeRecurso) {
  return useQuery({
    queryKey: chaves.lista(recurso),
    queryFn: () => api<Registro[]>("GET", `/api/r/${recurso}`),
  });
}

/** Depois de qualquer mudança, listas e prévia do site precisam buscar de novo. */
function useAtualizarTelas(recurso: NomeRecurso) {
  const cliente = useQueryClient();
  return () =>
    Promise.all([
      cliente.invalidateQueries({ queryKey: chaves.recurso(recurso) }),
      cliente.invalidateQueries({ queryKey: chaves.previa }),
      cliente.invalidateQueries({ queryKey: chaves.resumo }),
    ]);
}

export function useSalvar(recurso: NomeRecurso) {
  const atualizar = useAtualizarTelas(recurso);
  return useMutation({
    mutationFn: ({ id, corpo }: { id?: number | undefined; corpo: Record<string, unknown> }) =>
      id === undefined
        ? api<Registro>("POST", `/api/r/${recurso}`, corpo)
        : api<Registro>("PUT", `/api/r/${recurso}/${id}`, corpo),
    onSuccess: atualizar,
  });
}

export function useExcluir(recurso: NomeRecurso) {
  const atualizar = useAtualizarTelas(recurso);
  return useMutation({
    mutationFn: (id: number) => api("DELETE", `/api/r/${recurso}/${id}`),
    onSuccess: atualizar,
  });
}

export function useRestaurar(recurso: NomeRecurso) {
  const atualizar = useAtualizarTelas(recurso);
  return useMutation({
    mutationFn: (id: number) => api<Registro>("POST", `/api/r/${recurso}/${id}/restaurar`),
    onSuccess: atualizar,
  });
}

export function useReordenar(recurso: NomeRecurso) {
  const atualizar = useAtualizarTelas(recurso);
  return useMutation({
    mutationFn: (ids: number[]) => api("PUT", `/api/r/${recurso}/ordem`, { ids }),
    onSettled: atualizar,
  });
}
