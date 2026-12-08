import type { SiteData } from "@aplb/shared/site";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { aplicarFoco, montarPrevia, prefereMenosMovimento, usePreviaDados } from "../api/previa";
import { Botao } from "./Botao";

export const ESPERA_DA_PREVIA_MS = 300;
const LARGURAS = { computador: 1280, celular: 390 } as const;
type Aparelho = keyof typeof LARGURAS;
const ROTULOS: Record<Aparelho, string> = { computador: "Computador", celular: "Celular" };

/** Devolve o valor só depois de `ms` sem mudar; o primeiro valor passa direto. */
function useAtrasado<T>(valor: T | undefined, ms: number): T | undefined {
  const [atual, setAtual] = useState(valor);
  useEffect(() => {
    if (valor === atual) return;
    if (atual === undefined) {
      setAtual(valor);
      return;
    }
    const relogio = setTimeout(() => setAtual(valor), ms);
    return () => clearTimeout(relogio);
  }, [valor, atual, ms]);
  return atual;
}

type Props = {
  /** Página do site a mostrar, ex.: "/" ou "/noticias/assembleia". */
  caminho: string;
  /** Troca dados pelo que está no formulário, para a prévia mostrar a edição antes de salvar. */
  sobrepor?: (dados: SiteData) => SiteData;
  /** Valor de `data-edit` do trecho a rolar e destacar (ex.: "noticias:3:titulo"). */
  foco?: string;
  agora?: Date;
  className?: string;
};

export function Previa({ caminho, sobrepor, foco, agora, className = "" }: Props) {
  const dados = usePreviaDados();
  const [aparelho, setAparelho] = useState<Aparelho>("computador");
  const momento = useMemo(() => agora ?? new Date(), [agora]);
  const iframe = useRef<HTMLIFrameElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  const [medida, setMedida] = useState({ largura: 0, altura: 0 });

  const html = useMemo(
    () => (dados.data ? montarPrevia(caminho, dados.data, momento, sobrepor) : undefined),
    [dados.data, caminho, momento, sobrepor],
  );
  const exibido = useAtrasado(html, ESPERA_DA_PREVIA_MS);

  const focar = useCallback(() => {
    const documento = iframe.current?.contentDocument;
    if (documento && foco) return aplicarFoco(documento, foco, prefereMenosMovimento());
  }, [foco]);
  useEffect(() => focar(), [focar]);

  // O site é desenhado na largura real do aparelho e encolhido para caber na coluna.
  useEffect(() => {
    const el = caixa.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(([e]) => {
      if (e) setMedida({ largura: e.contentRect.width, altura: e.contentRect.height });
    });
    observador.observe(el);
    return () => observador.disconnect();
  }, [dados.isSuccess]);

  const larguraDoSite = LARGURAS[aparelho];
  const escala = medida.largura > 0 ? Math.min(1, medida.largura / larguraDoSite) : 1;
  const alturaDoSite = medida.altura > 0 ? medida.altura / escala : 800;

  return (
    <section aria-label="Prévia do site" className={`flex min-h-96 flex-col gap-2 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl">Como vai ficar no site</h2>
        <div
          role="group"
          aria-label="Tamanho da tela"
          className="flex overflow-hidden rounded-md border border-linha bg-white"
        >
          {(Object.keys(LARGURAS) as Aparelho[]).map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={aparelho === a}
              onClick={() => setAparelho(a)}
              className={`px-3 py-1.5 text-sm font-semibold transition-colors ${
                aparelho === a ? "bg-grafite text-white" : "hover:bg-linha"
              }`}
            >
              {ROTULOS[a]}
            </button>
          ))}
        </div>
      </div>

      {dados.isError ? (
        <div className="grid flex-1 place-items-center rounded-lg border border-linha bg-white p-6 text-center">
          <div className="space-y-3">
            <p role="alert">Não foi possível carregar a prévia do site.</p>
            <Botao variante="secundario" onClick={() => dados.refetch()}>
              Tentar de novo
            </Botao>
          </div>
        </div>
      ) : (
        <div
          ref={caixa}
          className="relative flex-1 overflow-hidden rounded-lg border border-linha bg-white"
        >
          {exibido === undefined && (
            <p
              role="status"
              className="absolute inset-0 grid animate-pulse place-items-center text-suave"
            >
              Carregando a prévia…
            </p>
          )}
          <div
            className="mx-auto h-full overflow-hidden transition-[width] duration-200 motion-reduce:transition-none"
            style={{ width: larguraDoSite * escala }}
          >
            <iframe
              ref={iframe}
              title="Prévia do site"
              sandbox="allow-same-origin allow-popups"
              srcDoc={exibido ?? ""}
              onLoad={focar}
              className="border-0 bg-white"
              style={{
                width: larguraDoSite,
                height: alturaDoSite,
                transform: `scale(${escala})`,
                transformOrigin: "top left",
              }}
            />
          </div>
        </div>
      )}
    </section>
  );
}
