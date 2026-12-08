import { slugify } from "@aplb/shared/schemas";
import type { SiteData } from "@aplb/shared/site";
import { EncerrarSessoes } from "./usuarios/EncerrarSessoes";
import type { ConfigModulo, ItemEmEdicao } from "../recursos/tipos";

type Lista = { id: number }[];

/** Troca (ou acrescenta, se for novo) o item editado na lista do site, para a prévia mostrar a edição. */
function trocar<T extends { id: number }>(
  lista: T[],
  item: ItemEmEdicao,
  extra: Partial<T> = {},
): T[] {
  const id = item.id ?? -1;
  const novo = {
    excluido_em: null,
    ordem: 9999,
    criado_em: new Date().toISOString(),
    atualizado_em: "",
    ...extra,
    ...item,
    id,
  } as unknown as T;
  return lista.some((x) => x.id === id)
    ? lista.map((x) => (x.id === id ? { ...x, ...novo } : x))
    : [...lista, novo];
}

const sobrepor =
  <K extends keyof SiteData>(chave: K, extra?: (item: ItemEmEdicao) => object) =>
  (d: SiteData, item: ItemEmEdicao): SiteData => ({
    ...d,
    [chave]: trocar(d[chave] as unknown as Lista, item, extra?.(item) as never),
  });

const slugDe = (i: ItemEmEdicao) =>
  String(i["slug"] || slugify(String(i["titulo"] ?? "")) || "novo");
const paraOSite = (d: SiteData) => d;

const NOTICIAS: ConfigModulo = {
  recurso: "noticias",
  titulo: "Notícias",
  singular: "notícia",
  campos: [
    { nome: "titulo", rotulo: "Título", tipo: "texto" },
    {
      nome: "categoria",
      rotulo: "Categoria",
      tipo: "texto",
      ajuda: "Ex.: Mobilização, Educação, Aviso.",
    },
    {
      nome: "resumo",
      rotulo: "Resumo",
      tipo: "textoLongo",
      ajuda: "Aparece na lista de notícias.",
    },
    { nome: "corpo", rotulo: "Texto da notícia", tipo: "rico" },
    { nome: "capa_midia_id", rotulo: "Foto de capa", tipo: "imagem" },
    { nome: "destaque", rotulo: "Mostrar em destaque no início", tipo: "booleano" },
    {
      nome: "publicar_em",
      rotulo: "Publicar só em (opcional)",
      tipo: "dataHora",
      ajuda: "Deixe vazio para publicar agora.",
    },
    { nome: "status", rotulo: "Situação", tipo: "selecao", opcoes: ["rascunho", "publicado"] },
  ],
  colunasLista: ["titulo", "categoria"],
  ordenavel: false,
  perfil: "editor",
  avisos: { publicado: "Notícia publicada", rascunho: "Notícia salva como rascunho" },
  caminhoPrevia: (i) => (i.id ? `/noticias/${slugDe(i)}` : "/noticias"),
  sobreporPrevia: sobrepor("noticias", (i) => ({
    slug: slugDe(i),
    status: "publicado" as const,
    publicar_em: null,
    autor_id: null,
    destaque: Boolean(i["destaque"]),
  })),
};

const EVENTOS: ConfigModulo = {
  recurso: "eventos",
  titulo: "Agenda",
  singular: "evento",
  campos: [
    { nome: "titulo", rotulo: "Nome do evento", tipo: "texto" },
    { nome: "data", rotulo: "Data", tipo: "data" },
    { nome: "hora", rotulo: "Horário", tipo: "texto", ajuda: "Ex.: 19h" },
    { nome: "local", rotulo: "Local", tipo: "texto" },
    { nome: "descricao", rotulo: "Descrição", tipo: "textoLongo" },
    { nome: "status", rotulo: "Situação", tipo: "selecao", opcoes: ["rascunho", "publicado"] },
  ],
  colunasLista: ["titulo", "data"],
  ordenavel: false,
  perfil: "editor",
  avisos: { publicado: "Evento publicado", rascunho: "Evento salvo como rascunho" },
  caminhoPrevia: () => "/agenda",
  sobreporPrevia: sobrepor("eventos", () => ({ status: "publicado" as const })),
};

const DOC_CATEGORIAS: ConfigModulo = {
  recurso: "doc_categorias",
  titulo: "Categorias de documentos",
  singular: "categoria",
  campos: [
    {
      nome: "grupo",
      rotulo: "Grupo",
      tipo: "selecao",
      opcoes: ["Publicações", "Transparência", "Legislação"],
    },
    { nome: "nome", rotulo: "Nome da categoria", tipo: "texto" },
  ],
  colunasLista: ["nome", "grupo"],
  ordenavel: true,
  perfil: "editor",
  caminhoPrevia: (i) =>
    i.id ? `/documentos/${String(i["slug"] ?? slugify(String(i["nome"] ?? "")))}` : "/",
  sobreporPrevia: sobrepor("docCategorias", (i) => ({
    slug: String(i["slug"] ?? slugify(String(i["nome"] ?? "novo"))),
  })),
};

const DOCUMENTOS: ConfigModulo = {
  recurso: "documentos",
  titulo: "Documentos",
  singular: "documento",
  campos: [
    {
      nome: "categoria_id",
      rotulo: "Categoria",
      tipo: "referencia",
      referencia: { recurso: "doc_categorias", rotulo: "nome" },
    },
    { nome: "numero", rotulo: "Número ou nome", tipo: "texto" },
    { nome: "data", rotulo: "Data", tipo: "data" },
    { nome: "descricao", rotulo: "Descrição", tipo: "textoLongo" },
    { nome: "midia_id", rotulo: "Arquivo em PDF", tipo: "pdf" },
    { nome: "status", rotulo: "Situação", tipo: "selecao", opcoes: ["rascunho", "publicado"] },
  ],
  colunasLista: ["numero", "data"],
  ordenavel: false,
  perfil: "editor",
  avisos: { publicado: "Documento publicado", rascunho: "Documento salvo como rascunho" },
  caminhoPrevia: () => "/",
  sobreporPrevia: sobrepor("documentos", () => ({ status: "publicado" as const })),
};

const ALBUNS: ConfigModulo = {
  recurso: "albuns",
  titulo: "Álbuns",
  singular: "álbum",
  campos: [
    { nome: "titulo", rotulo: "Título do álbum", tipo: "texto" },
    { nome: "data", rotulo: "Data", tipo: "data" },
    { nome: "capa_midia_id", rotulo: "Foto de capa", tipo: "imagem" },
  ],
  colunasLista: ["titulo", "data"],
  ordenavel: false,
  perfil: "editor",
  caminhoPrevia: (i) => (i.id ? `/galeria/${slugDe(i)}` : "/galeria"),
  sobreporPrevia: sobrepor("albuns", (i) => ({ slug: slugDe(i) })),
};

const FOTOS: ConfigModulo = {
  recurso: "fotos",
  titulo: "Fotos",
  singular: "foto",
  campos: [
    {
      nome: "album_id",
      rotulo: "Álbum",
      tipo: "referencia",
      referencia: { recurso: "albuns", rotulo: "titulo" },
    },
    { nome: "midia_id", rotulo: "Foto", tipo: "imagem" },
    { nome: "legenda", rotulo: "Legenda", tipo: "texto" },
  ],
  colunasLista: ["legenda"],
  ordenavel: true,
  perfil: "editor",
  caminhoPrevia: () => "/galeria",
  sobreporPrevia: sobrepor("fotos"),
};

const DIRETORIA: ConfigModulo = {
  recurso: "diretoria",
  titulo: "Diretoria",
  singular: "pessoa",
  campos: [
    { nome: "nome", rotulo: "Nome", tipo: "texto" },
    { nome: "cargo", rotulo: "Cargo", tipo: "texto" },
    { nome: "foto_midia_id", rotulo: "Foto", tipo: "imagem" },
  ],
  colunasLista: ["nome", "cargo"],
  ordenavel: true,
  perfil: "editor",
  caminhoPrevia: () => "/diretoria",
  sobreporPrevia: sobrepor("diretoria"),
};

const ESCOLAS: ConfigModulo = {
  recurso: "escolas",
  titulo: "Representantes por escola",
  singular: "escola",
  campos: [
    { nome: "escola", rotulo: "Escola", tipo: "texto" },
    { nome: "bairro", rotulo: "Bairro ou distrito", tipo: "texto" },
    { nome: "representante", rotulo: "Representante", tipo: "texto" },
  ],
  colunasLista: ["escola", "representante"],
  ordenavel: true,
  perfil: "editor",
  caminhoPrevia: () => "/estrutura",
  sobreporPrevia: sobrepor("escolas"),
};

const PAGINAS: ConfigModulo = {
  recurso: "paginas",
  titulo: "Páginas",
  singular: "página",
  campos: [
    { nome: "titulo", rotulo: "Título", tipo: "texto" },
    { nome: "corpo", rotulo: "Texto da página", tipo: "rico" },
  ],
  colunasLista: ["titulo", "slug"],
  ordenavel: false,
  perfil: "editor",
  caminhoPrevia: (i) =>
    i.id ? (slugDe(i) === "privacidade" ? "/privacidade" : `/institucional/${slugDe(i)}`) : "/",
  sobreporPrevia: sobrepor("paginas", (i) => ({ slug: slugDe(i) })),
};

const FAQ: ConfigModulo = {
  recurso: "faq",
  titulo: "Dúvidas frequentes",
  singular: "pergunta",
  campos: [
    { nome: "pergunta", rotulo: "Pergunta", tipo: "texto" },
    { nome: "resposta", rotulo: "Resposta", tipo: "textoLongo" },
  ],
  colunasLista: ["pergunta"],
  ordenavel: true,
  perfil: "editor",
  caminhoPrevia: () => "/duvidas",
  sobreporPrevia: sobrepor("faq"),
};

const BANNERS: ConfigModulo = {
  recurso: "banners",
  titulo: "Banners",
  singular: "banner",
  campos: [
    { nome: "etiqueta", rotulo: "Etiqueta (opcional)", tipo: "texto" },
    { nome: "titulo", rotulo: "Título", tipo: "texto" },
    { nome: "texto", rotulo: "Texto", tipo: "textoLongo" },
    { nome: "botao_texto", rotulo: "Texto do botão", tipo: "texto" },
    { nome: "botao_link", rotulo: "Para onde o botão leva", tipo: "texto" },
    {
      nome: "estilo",
      rotulo: "Cor do banner",
      tipo: "selecao",
      opcoes: ["grafite", "vermelho", "claro"],
      padrao: "grafite",
    },
    { nome: "ativo", rotulo: "Mostrar no site", tipo: "booleano", padrao: true },
  ],
  colunasLista: ["titulo"],
  ordenavel: true,
  perfil: "editor",
  caminhoPrevia: () => "/",
  sobreporPrevia: sobrepor("banners"),
};

const ATALHOS: ConfigModulo = {
  recurso: "atalhos",
  titulo: "Atalhos",
  singular: "atalho",
  campos: [
    { nome: "rotulo", rotulo: "Nome do atalho", tipo: "texto" },
    { nome: "link", rotulo: "Para onde leva", tipo: "texto", ajuda: "Ex.: /filie-se" },
    {
      nome: "icone",
      rotulo: "Ícone",
      tipo: "icone",
      padrao: "contato",
      opcoes: [
        "filiese",
        "convocacoes",
        "transparencia",
        "legislacao",
        "duvidas",
        "contato",
        "noticias",
        "agenda",
        "documentos",
        "galeria",
      ],
    },
  ],
  colunasLista: ["rotulo", "link"],
  ordenavel: true,
  perfil: "editor",
  caminhoPrevia: () => "/",
  sobreporPrevia: sobrepor("atalhos"),
};

const MENU: ConfigModulo = {
  recurso: "menu",
  titulo: "Menu do site",
  singular: "item do menu",
  campos: [
    { nome: "rotulo", rotulo: "Nome no menu", tipo: "texto" },
    {
      nome: "link",
      rotulo: "Para onde leva",
      tipo: "texto",
      ajuda: "Deixe vazio se o item só abre um submenu.",
    },
    {
      nome: "pai_id",
      rotulo: "Fica dentro de",
      tipo: "referencia",
      referencia: { recurso: "menu", rotulo: "rotulo", opcional: true },
      ajuda: "Escolha um item para criar um submenu. O menu tem no máximo 2 níveis.",
    },
  ],
  colunasLista: ["rotulo", "link"],
  ordenavel: true,
  perfil: "admin",
  caminhoPrevia: () => "/",
  sobreporPrevia: sobrepor("menu"),
};

const USUARIOS: ConfigModulo = {
  recurso: "usuarios",
  titulo: "Usuários",
  singular: "usuário",
  campos: [
    { nome: "nome", rotulo: "Nome", tipo: "texto" },
    { nome: "email", rotulo: "E-mail", tipo: "texto" },
    {
      nome: "perfil",
      rotulo: "Perfil",
      tipo: "selecao",
      opcoes: ["editor", "admin"],
      padrao: "editor",
      ajuda: "Editor mexe no conteúdo. Admin também cuida de usuários, menu e configurações.",
    },
    { nome: "ativo", rotulo: "Pode entrar no painel", tipo: "booleano", padrao: true },
    {
      nome: "senha",
      rotulo: "Senha",
      tipo: "senha",
      ajuda: "Pelo menos 10 caracteres. Ao editar, deixe vazio para manter a senha atual.",
    },
  ],
  colunasLista: ["nome", "email"],
  ordenavel: false,
  perfil: "admin",
  Acoes: EncerrarSessoes,
  caminhoPrevia: () => "/",
  sobreporPrevia: paraOSite,
};

/** Módulos que seguem o modelo padrão: lista, formulário e prévia. */
export const CONFIGS: Record<string, ConfigModulo> = {
  noticias: NOTICIAS,
  eventos: EVENTOS,
  doc_categorias: DOC_CATEGORIAS,
  documentos: DOCUMENTOS,
  albuns: ALBUNS,
  fotos: FOTOS,
  diretoria: DIRETORIA,
  escolas: ESCOLAS,
  paginas: PAGINAS,
  faq: FAQ,
  banners: BANNERS,
  atalhos: ATALHOS,
  menu: MENU,
  usuarios: USUARIOS,
};

export const ALBUNS_E_FOTOS = [CONFIGS["albuns"]!, CONFIGS["fotos"]!];
export const DOCUMENTOS_E_CATEGORIAS = [CONFIGS["documentos"]!, CONFIGS["doc_categorias"]!];
export const BANNERS_E_ATALHOS = [CONFIGS["banners"]!, CONFIGS["atalhos"]!];
export const DIRETORIA_E_ESCOLAS = [CONFIGS["diretoria"]!, CONFIGS["escolas"]!];
