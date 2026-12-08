import { renderRota, type SiteData } from "@aplb/shared/site";
import { useQuery } from "@tanstack/react-query";
import { api } from "./cliente";
import { chaves } from "./hooks";

export const DURACAO_DO_DESTAQUE_MS = 1200;
export const CLASSE_DESTAQUE = "previa-destaque";

/** Dentro da prévia: brilho rápido no trecho em edição (sem animação para quem pediu menos movimento). */
const ESTILO_DESTAQUE = `
.${CLASSE_DESTAQUE}{outline:3px solid #F6C200;outline-offset:4px;animation:previa-brilho ${DURACAO_DO_DESTAQUE_MS}ms ease-out}
@keyframes previa-brilho{0%{box-shadow:0 0 0 0 rgba(246,194,0,.9)}100%{box-shadow:0 0 0 20px rgba(246,194,0,0)}}
@media (prefers-reduced-motion:reduce){.${CLASSE_DESTAQUE}{animation:none}}
`;

/** Tudo o que o site mostra, incluindo rascunhos. Atualiza a cada salvamento (o painel invalida esta chave). */
export function usePreviaDados() {
  return useQuery({
    queryKey: chaves.previa,
    queryFn: () => api<SiteData>("GET", "/api/previa/dados"),
    staleTime: 15_000,
  });
}

/**
 * Desenha a página do site com as mesmas funções do servidor (prévia = site).
 * `sobrepor` troca dados pelo que a pessoa está digitando, antes de salvar.
 */
export function montarPrevia(
  caminho: string,
  dados: SiteData,
  agora: Date,
  sobrepor?: (dados: SiteData) => SiteData,
): string {
  const [rota = "/", consulta = ""] = caminho.split("?");
  const { html } = renderRota(
    rota,
    new URLSearchParams(consulta),
    sobrepor ? sobrepor(dados) : dados,
    {
      agora,
      modo: "previa",
    },
  );
  return html.replace("</head>", `<style>${ESTILO_DESTAQUE}</style></head>`);
}

/**
 * Rola a prévia até o trecho `[data-edit="<foco>"]` e o destaca por 1,2 s.
 * Devolve uma função que cancela o fim do destaque.
 */
export function aplicarFoco(
  documento: Document,
  foco: string,
  reduzirMovimento: boolean,
): () => void {
  const alvo = [...documento.querySelectorAll<HTMLElement>("[data-edit]")].find(
    (e) => e.getAttribute("data-edit") === foco,
  );
  if (!alvo) return () => {};
  alvo.scrollIntoView?.({ block: "center", behavior: reduzirMovimento ? "auto" : "smooth" });
  alvo.classList.add(CLASSE_DESTAQUE);
  const relogio = setTimeout(() => alvo.classList.remove(CLASSE_DESTAQUE), DURACAO_DO_DESTAQUE_MS);
  return () => clearTimeout(relogio);
}

export const prefereMenosMovimento = (): boolean =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
