import type {
  Album,
  Atalho,
  Banner,
  DocCategoria,
  Documento,
  Escola,
  Evento,
  Faq,
  Foto,
  ItemMenu,
  MembroDiretoria,
  Noticia,
  Pagina,
} from "@aplb/shared/schemas";
import { visiveis, type SiteData } from "@aplb/shared/site";
import type { Relogio } from "../infra/clock";
import type { Registro, Repositorio } from "../infra/repositorio";
import { lerConfigSite } from "../repos/config";
import { listarMidias } from "../repos/midias";
import type { NomeRecurso } from "../repos/recursos";

export type Repos = Record<NomeRecurso, Repositorio>;

const como = <T>(registros: Registro[]): T[] => registros as unknown as T[];

/** Reúne tudo o que o site precisa em um único objeto, já sem o que o público não pode ver. */
export class SiteService {
  constructor(
    private readonly repos: Repos,
    private readonly db: D1Database,
    private readonly relogio: Relogio,
  ) {}

  async carregarDados(opcoes: { incluirRascunhos?: boolean } = {}): Promise<SiteData> {
    const r = this.repos;
    const [
      config,
      menu,
      banners,
      atalhos,
      noticias,
      eventos,
      docCategorias,
      documentos,
      albuns,
      fotos,
      diretoria,
      escolas,
      paginas,
      faq,
      midias,
    ] = await Promise.all([
      lerConfigSite(this.db),
      r.menu.listar(),
      r.banners.listar(),
      r.atalhos.listar(),
      r.noticias.listar(),
      r.eventos.listar(),
      r.doc_categorias.listar(),
      r.documentos.listar(),
      r.albuns.listar(),
      r.fotos.listar(),
      r.diretoria.listar(),
      r.escolas.listar(),
      r.paginas.listar(),
      r.faq.listar(),
      listarMidias(this.db),
    ]);

    const publicados = <T extends { status: string }>(itens: T[]): T[] =>
      opcoes.incluirRascunhos ? itens : itens.filter((i) => i.status === "publicado");
    const todasNoticias = como<Noticia>(noticias);

    return {
      config,
      menu: como<ItemMenu>(menu),
      banners: como<Banner>(banners),
      atalhos: como<Atalho>(atalhos),
      noticias: opcoes.incluirRascunhos
        ? todasNoticias
        : visiveis(todasNoticias, this.relogio.agora()),
      eventos: publicados(como<Evento>(eventos)),
      docCategorias: como<DocCategoria>(docCategorias),
      documentos: publicados(como<Documento>(documentos)),
      albuns: como<Album>(albuns),
      fotos: como<Foto>(fotos),
      diretoria: como<MembroDiretoria>(diretoria),
      escolas: como<Escola>(escolas),
      paginas: como<Pagina>(paginas),
      faq: como<Faq>(faq),
      midias: Object.fromEntries(midias.map((m) => [m.id, m])),
    };
  }
}
