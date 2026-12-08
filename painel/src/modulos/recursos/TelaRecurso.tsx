import { useCallback, useState } from "react";
import { api } from "../../api/cliente";
import { type Registro, useLista } from "../../api/recursos";
import { FormRecurso } from "../../recursos/FormRecurso";
import { ListaRecurso } from "../../recursos/ListaRecurso";
import type { ConfigModulo, ItemEmEdicao } from "../../recursos/tipos";
import { Previa } from "../../ui/Previa";
import { useToast } from "../../ui/Toast";
import { useQueryClient } from "@tanstack/react-query";
import { chaves } from "../../api/hooks";

type Props = {
  titulo: string;
  /** Mais de uma configuração vira abas (ex.: Documentos e Categorias). */
  configs: ConfigModulo[];
};

/** Tela padrão de um módulo: lista à esquerda, formulário embaixo e prévia do site ao lado. */
export function TelaRecurso({ titulo, configs }: Props) {
  const [aba, setAba] = useState(0);
  const config = configs[aba] ?? configs[0]!;
  return (
    <section className="space-y-5">
      <h1 className="text-4xl">{titulo}</h1>
      {configs.length > 1 && (
        <div role="tablist" aria-label={titulo} className="flex gap-1 border-b border-linha">
          {configs.map((c, i) => (
            <button
              key={c.recurso}
              role="tab"
              type="button"
              aria-selected={i === aba}
              onClick={() => setAba(i)}
              className={`-mb-px border-b-4 px-4 py-2 font-semibold ${i === aba ? "border-vermelho" : "border-transparent text-grafite-2 hover:text-grafite"}`}
            >
              {c.titulo}
            </button>
          ))}
        </div>
      )}
      <Painel key={config.recurso} config={config} />
    </section>
  );
}

function Painel({ config }: { config: ConfigModulo }) {
  const [aberto, setAberto] = useState<Registro | "novo" | null>(null);
  const [emEdicao, setEmEdicao] = useState<ItemEmEdicao | null>(null);
  const [foco, setFoco] = useState<string | undefined>();
  const [versao, setVersao] = useState(0);
  const toast = useToast();
  const cliente = useQueryClient();
  const lista = useLista(config.recurso);

  const sobrepor = useCallback(
    (d: Parameters<ConfigModulo["sobreporPrevia"]>[0]) =>
      emEdicao ? config.sobreporPrevia(d, emEdicao) : d,
    [config, emEdicao],
  );

  const fechar = () => {
    setAberto(null);
    setEmEdicao(null);
    setFoco(undefined);
  };

  const aoSalvar = (registro: Registro) => {
    const antes = aberto && aberto !== "novo" ? aberto : null;
    const texto =
      registro["status"] === "rascunho"
        ? (config.avisos?.rascunho ?? "Salvo como rascunho")
        : (config.avisos?.publicado ?? "Alterações salvas");
    toast.mostrar({
      texto,
      desfazer: async () => {
        if (antes) {
          const corpo: Record<string, unknown> = { atualizado_em: registro.atualizado_em };
          for (const c of config.campos) if (c.tipo !== "senha") corpo[c.nome] = antes[c.nome];
          await api("PUT", `/api/r/${config.recurso}/${registro.id}`, corpo);
        } else {
          await api("DELETE", `/api/r/${config.recurso}/${registro.id}`);
        }
        await Promise.all([
          cliente.invalidateQueries({ queryKey: chaves.recurso(config.recurso) }),
          cliente.invalidateQueries({ queryKey: chaves.previa }),
        ]);
      },
    });
    fechar();
  };

  const itemAtual = aberto && aberto !== "novo" ? aberto : undefined;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,32rem)_minmax(0,1fr)]">
      <div className="space-y-6">
        <ListaRecurso
          config={config}
          selecionadoId={itemAtual?.id}
          aoAbrir={(i) => {
            setAberto(i);
            setEmEdicao(i);
            setVersao((v) => v + 1);
          }}
          aoNovo={() => {
            setAberto("novo");
            setEmEdicao({});
            setVersao((v) => v + 1);
          }}
        />
        {aberto !== null && (
          <div className="rounded-xl border border-linha bg-white p-5">
            <h2 className="mb-4 text-2xl">
              {itemAtual ? `Editar ${config.singular}` : `Novo item: ${config.singular}`}
            </h2>
            <FormRecurso
              key={`${versao}`}
              config={config}
              item={itemAtual}
              aoSalvar={aoSalvar}
              aoCancelar={fechar}
              aoExcluir={fechar}
              aoRecarregar={() => {
                void lista.refetch().then((r) => {
                  const novo = r.data?.find((x) => x.id === itemAtual?.id);
                  if (novo) {
                    setAberto(novo);
                    setEmEdicao(novo);
                  }
                  setVersao((v) => v + 1);
                });
              }}
              aoMudar={(valores, f) => {
                setEmEdicao(valores);
                setFoco(f);
              }}
            />
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-2">
        <h2 className="text-xl">Como fica no site</h2>
        <Previa
          caminho={emEdicao ? config.caminhoPrevia(emEdicao) : config.caminhoPrevia({})}
          sobrepor={sobrepor}
          {...(foco ? { foco } : {})}
        />
      </div>
    </div>
  );
}
