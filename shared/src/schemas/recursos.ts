/** Os tipos de conteúdo editáveis. Servidor e painel usam esta lista (uma só fonte). */
export const NOMES_RECURSOS = [
  "noticias",
  "eventos",
  "doc_categorias",
  "documentos",
  "albuns",
  "fotos",
  "diretoria",
  "escolas",
  "paginas",
  "faq",
  "banners",
  "atalhos",
  "menu",
  "mensagens",
  "usuarios",
] as const;
export type NomeRecurso = (typeof NOMES_RECURSOS)[number];

export const ehRecurso = (nome: string): nome is NomeRecurso =>
  (NOMES_RECURSOS as readonly string[]).includes(nome);
