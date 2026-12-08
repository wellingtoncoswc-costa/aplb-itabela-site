import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type FormEvent, useEffect, useState } from "react";
import { api, ErroApi } from "../../api/cliente";
import { chaves } from "../../api/hooks";
import { Botao } from "../../ui/Botao";
import { Campo } from "../../ui/Campo";
import { useToast } from "../../ui/Toast";

import type { Config } from "@aplb/shared/schemas";

type Link = Config["links_uteis"][number];

const CAMPOS: Array<[string, string, string?]> = [
  ["nome_nucleo", "Nome do núcleo"],
  ["endereco", "Endereço"],
  ["cep", "CEP"],
  ["telefone", "Telefone"],
  ["horario", "Horário de atendimento"],
  ["email", "E-mail público"],
  [
    "email_aviso",
    "E-mail que recebe os avisos do site",
    "Quando alguém filia ou envia contato, o aviso chega aqui.",
  ],
  ["whatsapp", "WhatsApp"],
  ["instagram", "Endereço do Instagram"],
  ["facebook", "Endereço do Facebook"],
  ["texto_rodape", "Frase do rodapé"],
];

export function Configuracoes() {
  const cliente = useQueryClient();
  const toast = useToast();
  const atual = useQuery({
    queryKey: ["config"],
    queryFn: () => api<Config>("GET", "/api/config"),
  });
  const [valores, setValores] = useState<Config | null>(null);
  const [erros, setErros] = useState<Record<string, string>>({});
  useEffect(() => {
    if (atual.data && !valores) setValores(atual.data);
  }, [atual.data, valores]);

  const salvar = useMutation({
    mutationFn: (c: Config) => api<Config>("PUT", "/api/config", c),
    onSuccess: async () => {
      toast.mostrar({ texto: "Configurações salvas" });
      await cliente.invalidateQueries({ queryKey: chaves.previa });
    },
    onError: (e) => {
      if (e instanceof ErroApi && e.campos) setErros(e.campos);
      toast.mostrar({ texto: e instanceof Error ? e.message : "Não foi possível salvar." });
    },
  });
  const semente = useMutation({
    mutationFn: () => api("POST", "/api/semente"),
    onSuccess: async () => {
      toast.mostrar({ texto: "Conteúdo de exemplo carregado" });
      await cliente.invalidateQueries();
    },
    onError: (e) =>
      toast.mostrar({ texto: e instanceof Error ? e.message : "Não foi possível carregar." }),
  });

  if (!valores) return <p className="text-suave">Carregando…</p>;
  const mudar = (nome: string, v: string) => setValores({ ...valores, [nome]: v });
  const mudarLink = (i: number, parte: keyof Link, v: string) =>
    setValores({
      ...valores,
      links_uteis: valores.links_uteis.map((l, j) => (j === i ? { ...l, [parte]: v } : l)),
    });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    setErros({});
    salvar.mutate(valores);
  };

  return (
    <section className="max-w-2xl space-y-5">
      <h1 className="text-4xl">Configurações</h1>
      <form onSubmit={enviar} noValidate className="space-y-4">
        {CAMPOS.map(([nome, rotulo, ajuda]) => (
          <Campo
            key={nome}
            rotulo={rotulo}
            value={String((valores as Record<string, unknown>)[nome] ?? "")}
            onChange={(e) => mudar(nome, e.target.value)}
            erro={erros[nome]}
            {...(ajuda ? { ajuda } : {})}
          />
        ))}
        <fieldset className="space-y-3">
          <legend className="font-semibold">Links úteis do rodapé</legend>
          {valores.links_uteis.map((l, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <Campo
                rotulo="Nome do link"
                value={l.rotulo}
                onChange={(e) => mudarLink(i, "rotulo", e.target.value)}
              />
              <Campo
                rotulo="Endereço"
                value={l.url}
                onChange={(e) => mudarLink(i, "url", e.target.value)}
              />
              <Botao
                variante="fantasma"
                onClick={() =>
                  setValores({
                    ...valores,
                    links_uteis: valores.links_uteis.filter((_, j) => j !== i),
                  })
                }
              >
                Remover
              </Botao>
            </div>
          ))}
          <Botao
            variante="secundario"
            onClick={() =>
              setValores({
                ...valores,
                links_uteis: [...valores.links_uteis, { rotulo: "", url: "" }],
              })
            }
          >
            Adicionar link
          </Botao>
        </fieldset>
        <Botao type="submit" carregando={salvar.isPending}>
          Salvar configurações
        </Botao>
      </form>
      <div className="space-y-2 border-t border-linha pt-5">
        <h2 className="text-2xl">Primeiro uso</h2>
        <p className="text-grafite-2">
          Preenche um site recém-criado com o conteúdo de exemplo. Só funciona com o site vazio.
        </p>
        <Botao
          variante="secundario"
          carregando={semente.isPending}
          onClick={() => semente.mutate()}
        >
          Carregar conteúdo de exemplo
        </Botao>
      </div>
    </section>
  );
}
