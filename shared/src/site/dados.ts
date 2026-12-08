import type {
  Album,
  Atalho,
  Banner,
  Config,
  DocCategoria,
  Documento,
  Escola,
  Evento,
  Faq,
  Foto,
  ItemMenu,
  MembroDiretoria,
  Midia,
  Noticia,
  Pagina,
} from "../schemas/index";

export type SiteData = {
  config: Config;
  menu: ItemMenu[];
  banners: Banner[];
  atalhos: Atalho[];
  noticias: Noticia[];
  eventos: Evento[];
  docCategorias: DocCategoria[];
  documentos: Documento[];
  albuns: Album[];
  fotos: Foto[];
  diretoria: MembroDiretoria[];
  escolas: Escola[];
  paginas: Pagina[];
  faq: Faq[];
  midias: Record<number, Midia>;
};

export type OpcoesRender = {
  agora: Date;
  modo: "publico" | "previa";
  turnstileSiteKey?: string;
};

/** Data (AAAA-MM-DD) em que uma notícia aparece no site. */
export function dataDaNoticia(n: Noticia): string {
  return (n.publicar_em ?? n.criado_em).slice(0, 10);
}

/** Notícias que o público pode ver: publicadas, ou agendadas cuja hora já chegou. Mais recentes primeiro. */
export function visiveis(noticias: Noticia[], agora: Date): Noticia[] {
  const limite = agora.toISOString();
  return noticias
    .filter((n) => {
      if (n.excluido_em) return false;
      if (n.status === "publicado") return true;
      return n.status === "agendado" && n.publicar_em !== null && n.publicar_em <= limite;
    })
    .sort((a, b) =>
      dataDaNoticia(a) < dataDaNoticia(b)
        ? 1
        : dataDaNoticia(a) > dataDaNoticia(b)
          ? -1
          : b.id - a.id,
    );
}

export const ativos = <T extends { excluido_em: string | null }>(itens: T[]): T[] =>
  itens.filter((i) => !i.excluido_em);

export const porOrdem = <T extends { ordem: number; id: number }>(itens: T[]): T[] =>
  [...itens].sort((a, b) => a.ordem - b.ordem || a.id - b.id);

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const mesCurto = (data: string): string => MESES_CURTOS[Number(data.slice(5, 7)) - 1] ?? "";
export const diaDe = (data: string): string => data.slice(8, 10);

export function dataCurta(data: string): string {
  return `${data.slice(8, 10)}/${data.slice(5, 7)}/${data.slice(0, 4)}`;
}

export function dataLonga(data: string): string {
  return `${Number(data.slice(8, 10))} de ${MESES[Number(data.slice(5, 7)) - 1] ?? ""} de ${data.slice(0, 4)}`;
}

/** Só deixa passar endereços que o site pode abrir; qualquer outra coisa (javascript:, data:) vira "#". */
export function linkSeguro(url: string): string {
  const u = url.trim();
  if (/^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(u)) return u;
  return "#";
}

export function urlMidia(dados: SiteData, id: number | null): string | null {
  if (id === null) return null;
  const m = dados.midias[id];
  return m ? `/midia/${m.chave_r2}` : null;
}

export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}
