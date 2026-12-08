import { env } from "cloudflare:workers";

const TABELAS = [
  "acessos_mensagens",
  "tentativas",
  "historico",
  "fotos",
  "documentos",
  "doc_categorias",
  "albuns",
  "noticias",
  "eventos",
  "diretoria",
  "escolas",
  "paginas",
  "faq",
  "banners",
  "atalhos",
  "menu",
  "mensagens",
  "midias",
  "sessoes",
  "usuarios",
  "config",
];

export async function limparBanco(): Promise<void> {
  for (const t of TABELAS) await env.DB.prepare(`DELETE FROM "${t}"`).run();
}
