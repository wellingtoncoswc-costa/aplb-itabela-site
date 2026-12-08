import type { NomeRecurso } from "@aplb/shared/schemas";
import type { SiteData } from "@aplb/shared/site";
import type { ComponentType } from "react";
import type { Registro } from "../api/recursos";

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
  | "icone"
  | "senha"
  | "referencia";

export type ConfigCampo = {
  /** Nome da coluna no servidor. */
  nome: string;
  /** Texto que a pessoa vê acima do campo. */
  rotulo: string;
  tipo: TipoCampo;
  /** Escolhas de `selecao` e `icone`. */
  opcoes?: string[];
  ajuda?: string;
  /** Valor de um item novo (ex.: "Mostrar no site" já marcado). */
  padrao?: unknown;
  /** Para `referencia`: de que lista vem a escolha e qual campo mostrar. */
  referencia?: { recurso: NomeRecurso; rotulo: string; opcional?: boolean };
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
  /** Avisos depois de salvar (concordam com o gênero: "Notícia publicada", "Evento publicado"). */
  avisos?: { publicado: string; rascunho: string };
  /** Botões extras ao lado de "Mover para a lixeira" (ex.: encerrar sessões de um usuário). */
  Acoes?: ComponentType<{ item: Registro }>;
  /** Página do site que a prévia mostra para este item. */
  caminhoPrevia: (item: ItemEmEdicao) => string;
  /** Troca, nos dados do site, o item pelo que está no formulário. */
  sobreporPrevia: (dados: SiteData, item: ItemEmEdicao) => SiteData;
};
