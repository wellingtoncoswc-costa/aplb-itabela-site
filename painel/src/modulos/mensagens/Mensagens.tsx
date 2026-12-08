import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../../api/cliente";
import { chaves } from "../../api/hooks";
import { type Registro, useExcluir, useLista, useRestaurar } from "../../api/recursos";
import { Botao } from "../../ui/Botao";
import { useToast } from "../../ui/Toast";

const ROTULOS: Record<string, string> = {
  nome: "Nome",
  email: "E-mail",
  telefone: "Telefone / WhatsApp",
  escola: "Escola",
  situacao: "Situação",
  assunto: "Assunto",
  mensagem: "Mensagem",
};

const dados = (m: Registro) => (m["dados"] ?? {}) as Record<string, unknown>;
const quando = (iso: unknown) => new Date(String(iso)).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });

export function Mensagens() {
  const lista = useLista("mensagens");
  const cliente = useQueryClient();
  const toast = useToast();
  const excluir = useExcluir("mensagens");
  const restaurar = useRestaurar("mensagens");
  const [abertaId, setAbertaId] = useState<number | null>(null);
  const aberta = lista.data?.find((m) => m.id === abertaId);

  const marcar = useMutation({
    mutationFn: ({ m, lida }: { m: Registro; lida: boolean }) =>
      api("PUT", `/api/r/mensagens/${m.id}`, { lida, atualizado_em: m.atualizado_em }),
    onSettled: () =>
      Promise.all([
        cliente.invalidateQueries({ queryKey: chaves.mensagens }),
        cliente.invalidateQueries({ queryKey: chaves.resumo }),
      ]),
  });

  const abrir = (m: Registro) => {
    setAbertaId(m.id);
    if (!m["lida"]) marcar.mutate({ m, lida: true });
  };

  const apagar = async (m: Registro) => {
    await excluir.mutateAsync(m.id);
    setAbertaId(null);
    toast.mostrar({ texto: "Mensagem movida para a lixeira.", desfazer: async () => void (await restaurar.mutateAsync(m.id)) });
  };

  return (
    <section className="space-y-5">
      <h1 className="text-4xl">Mensagens</h1>
      <p className="max-w-2xl text-grafite-2">
        Pedidos de filiação e contatos enviados pelo site. Elas ficam guardadas por 12 meses.
      </p>
      {lista.isPending ? (
        <p className="text-suave">Carregando…</p>
      ) : (lista.data ?? []).length === 0 ? (
        <p className="rounded-md border border-dashed border-linha p-6 text-center text-grafite-2">Nenhuma mensagem ainda.</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <ul className="space-y-2">
            {(lista.data ?? []).map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => abrir(m)}
                  aria-current={m.id === abertaId || undefined}
                  className={`flex w-full items-start gap-3 rounded-md border bg-white px-3 py-3 text-left hover:bg-papel ${m.id === abertaId ? "border-vermelho" : "border-linha"}`}
                >
                  {!m["lida"] && <span aria-label="Não lida" className="mt-2 size-2.5 shrink-0 rounded-full bg-vermelho" />}
                  <span className="min-w-0">
                    <span className={`block truncate ${m["lida"] ? "" : "font-bold"}`}>{String(dados(m)["nome"] ?? "Sem nome")}</span>
                    <span className="block truncate text-sm text-suave">
                      {m["tipo"] === "filiacao" ? "Pedido de filiação" : String(dados(m)["assunto"] ?? "Contato")} · {quando(m["criado_em"])}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {aberta && (
            <article className="space-y-4 rounded-xl border border-linha bg-white p-5" aria-label="Mensagem aberta">
              <dl className="space-y-3">
                {Object.entries(dados(aberta))
                  .filter(([k, v]) => ROTULOS[k] && v !== "")
                  .map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-sm font-semibold text-suave">{ROTULOS[k]}</dt>
                      <dd className="whitespace-pre-wrap break-words">{String(v)}</dd>
                    </div>
                  ))}
              </dl>
              <div className="flex gap-2 border-t border-linha pt-4">
                <Botao variante="secundario" onClick={() => marcar.mutate({ m: aberta, lida: !aberta["lida"] })}>
                  {aberta["lida"] ? "Marcar como não lida" : "Marcar como lida"}
                </Botao>
                <Botao variante="perigo" onClick={() => void apagar(aberta)}>
                  Mover para a lixeira
                </Botao>
              </div>
            </article>
          )}
        </div>
      )}
    </section>
  );
}
