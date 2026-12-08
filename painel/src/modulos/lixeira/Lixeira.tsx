import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/cliente";
import { chaves } from "../../api/hooks";
import { Botao } from "../../ui/Botao";
import { useToast } from "../../ui/Toast";
import { CONFIGS } from "../registro";

type ItemLixeira = { recurso: string; id: number; titulo: string; excluido_em: string };

const quando = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

export function Lixeira() {
  const cliente = useQueryClient();
  const toast = useToast();
  const lista = useQuery({
    queryKey: chaves.lixeira,
    queryFn: () => api<{ itens: ItemLixeira[] }>("GET", "/api/lixeira"),
  });
  const restaurar = useMutation({
    mutationFn: (i: ItemLixeira) => api("POST", `/api/r/${i.recurso}/${i.id}/restaurar`),
    onSuccess: async () => {
      toast.mostrar({ texto: "Restaurado" });
      await Promise.all([
        cliente.invalidateQueries({ queryKey: chaves.lixeira }),
        cliente.invalidateQueries({ queryKey: ["recurso"] }),
        cliente.invalidateQueries({ queryKey: chaves.previa }),
        cliente.invalidateQueries({ queryKey: chaves.resumo }),
      ]);
    },
    onError: (e) =>
      toast.mostrar({ texto: e instanceof Error ? e.message : "Não foi possível restaurar." }),
  });

  return (
    <section className="max-w-3xl space-y-4">
      <h1 className="text-4xl">Lixeira</h1>
      <p className="text-grafite-2">
        Os itens ficam aqui por 30 dias. Depois disso são apagados de vez.
      </p>
      {lista.isPending ? (
        <p className="text-suave">Carregando…</p>
      ) : lista.isError ? (
        <p role="alert" className="text-vermelho">
          Não foi possível abrir a lixeira.
        </p>
      ) : lista.data.itens.length === 0 ? (
        <p className="rounded-md border border-dashed border-linha p-6 text-center text-grafite-2">
          A lixeira está vazia.
        </p>
      ) : (
        <ul className="space-y-2">
          {lista.data.itens.map((i) => (
            <li
              key={`${i.recurso}-${i.id}`}
              className="flex items-center gap-3 rounded-md border border-linha bg-white p-3"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{i.titulo}</span>
                <span className="block text-sm text-suave">
                  {CONFIGS[i.recurso]?.singular ?? i.recurso} · apagado em {quando(i.excluido_em)}
                </span>
              </span>
              <Botao
                variante="secundario"
                carregando={restaurar.isPending && restaurar.variables === i}
                onClick={() => restaurar.mutate(i)}
              >
                Restaurar
              </Botao>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
