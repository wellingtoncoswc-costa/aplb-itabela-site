import { type Registro, useLista, useReordenar } from "../api/recursos";
import { Botao } from "../ui/Botao";
import { ListaOrdenavel } from "../ui/ListaOrdenavel";
import type { ConfigModulo } from "./tipos";

type Props = {
  config: ConfigModulo;
  selecionadoId?: number | undefined;
  aoAbrir: (item: Registro) => void;
  aoNovo: () => void;
};

const celula = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : String(v));

function Linha({
  config,
  item,
  selecionado,
  aoAbrir,
  alca,
}: {
  config: ConfigModulo;
  item: Registro;
  selecionado: boolean;
  aoAbrir: (item: Registro) => void;
  alca?: React.ReactNode;
}) {
  const [primeira, ...outras] = config.colunasLista;
  const rascunho = item["status"] === "rascunho";
  return (
    <div
      className={`flex items-center gap-2 rounded-md border bg-white ${selecionado ? "border-vermelho" : "border-linha"}`}
    >
      {alca}
      <button
        type="button"
        onClick={() => aoAbrir(item)}
        aria-current={selecionado || undefined}
        className="flex min-w-0 flex-1 flex-col items-start gap-0.5 px-3 py-3 text-left hover:bg-papel"
      >
        <span className="max-w-full truncate font-semibold">{celula(item[primeira ?? ""])}</span>
        {outras.length > 0 && (
          <span className="max-w-full truncate text-sm text-suave">
            {outras.map((c) => celula(item[c])).join(" · ")}
          </span>
        )}
      </button>
      {rascunho && (
        <span className="mr-3 rounded bg-sol/30 px-2 py-0.5 text-sm font-medium">Rascunho</span>
      )}
    </div>
  );
}

export function ListaRecurso({ config, selecionadoId, aoAbrir, aoNovo }: Props) {
  const lista = useLista(config.recurso);
  const reordenar = useReordenar(config.recurso);

  if (lista.isPending) return <p className="text-suave">Carregando…</p>;
  if (lista.isError) {
    return (
      <div role="alert" className="space-y-2">
        <p className="text-vermelho">Não foi possível carregar a lista.</p>
        <Botao variante="secundario" onClick={() => void lista.refetch()}>
          Tentar de novo
        </Botao>
      </div>
    );
  }

  const itens = lista.data;
  return (
    <section aria-label={config.titulo} className="space-y-3">
      <Botao onClick={aoNovo}>Novo item: {config.singular}</Botao>
      {itens.length === 0 ? (
        <p className="rounded-md border border-dashed border-linha p-6 text-center text-grafite-2">
          Ainda não há nada aqui. Use o botão acima para criar{" "}
          {config.singular === "notícia" ? "a primeira" : "o primeiro"} item.
        </p>
      ) : config.ordenavel ? (
        <ListaOrdenavel
          itens={itens}
          aoReordenar={(ids) => reordenar.mutate(ids)}
          rotuloDe={(i) => celula(i[config.colunasLista[0] ?? ""])}
          renderItem={(item, alca) => (
            <Linha
              config={config}
              item={item}
              selecionado={item.id === selecionadoId}
              aoAbrir={aoAbrir}
              alca={alca}
            />
          )}
        />
      ) : (
        <ul className="space-y-2">
          {itens.map((item) => (
            <li key={item.id}>
              <Linha
                config={config}
                item={item}
                selecionado={item.id === selecionadoId}
                aoAbrir={aoAbrir}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
