import type { NomeRecurso } from "@aplb/shared/schemas";
import type { SiteData } from "@aplb/shared/site";

export type TipoCampo =
  | "texto"
  | "textoLongo"
  | "rico"
  | "data"
  | "hora"
  | "dataHora"
  | "selecao"
  | "imagem"
  | "pdf"
  | "booleano"
  | "icone";

export type ConfigCampo = {
  /** Nome da coluna no servidor. */
  nome: string;
  /** Texto que a pessoa vê acima do campo. */
  rotulo: string;
  tipo: TipoCampo;
  /** Escolhas de `selecao` e `icone`. */
  opcoes?: string[];
  ajuda?: string;
  /** Trecho da prévia a destacar ao editar (padrão: o próprio nome do campo). */
  editFoco?: string;
};

export type Valores = Record<string, unknown>;
/** O que está no formulário agora, com o `id` quando o item já existe. */
export type ItemEmEdicao = Valores & { id?: number };

/** Descreve um módulo do painel; lista, formulário e prévia nascem daqui. */
export type ConfigModulo = {
  recurso: NomeRecurso;
  /** Nome do módulo, no plural ("Notícias"). */
  titulo: string;
  /** Nome de um item, para botões e avisos ("notícia"). */
  singular: string;
  campos: ConfigCampo[];
  /** Campos mostrados na lista; o primeiro é o título da linha. */
  colunasLista: string[];
  ordenavel: boolean;
  perfil: "editor" | "admin";
  /** Página do site que a prévia mostra para este item. */
  caminhoPrevia: (item: ItemEmEdicao) => string;
  /** Troca, nos dados do site, o item pelo que está no formulário. */
  sobreporPrevia: (dados: SiteData, item: ItemEmEdicao) => SiteData;
};
