import type { Midia } from "@aplb/shared/schemas";
import { useQuery } from "@tanstack/react-query";
import { api, ErroApi, EVENTO_SESSAO_EXPIRADA, MSG_GENERICA, MSG_SEM_CONEXAO } from "./cliente";
import { chaves } from "./hooks";

export const useMidias = () =>
  useQuery({
    queryKey: chaves.midias,
    queryFn: () => api<Midia[]>("GET", "/api/midias"),
    staleTime: 60_000,
  });

/** Endereço público do arquivo (o mesmo que o site usa). */
export const urlDaMidia = (m: Pick<Midia, "chave_r2">) => `/midia/${m.chave_r2}`;

/**
 * Envia um arquivo com barra de progresso. Usa XMLHttpRequest porque `fetch` ainda não informa
 * o andamento do envio.
 */
export function enviarMidia(
  arquivo: File,
  aoProgresso?: (porcento: number) => void,
): Promise<Midia> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/midias");
    xhr.setRequestHeader("X-Requested-With", "painel");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) aoProgresso?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new ErroApi(0, MSG_SEM_CONEXAO));
    xhr.onload = () => {
      let dados: (Midia & { erro?: string }) | null = null;
      try {
        dados = JSON.parse(xhr.responseText);
      } catch {
        /* resposta sem JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300 && dados) return resolve(dados);
      if (xhr.status === 401) window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
      reject(new ErroApi(xhr.status, dados?.erro ?? MSG_GENERICA));
    };
    const form = new FormData();
    form.set("arquivo", arquivo);
    xhr.send(form);
  });
}
