import type { ZodType } from "zod";

export type Registro = {
  id: number;
  criado_em: string;
  atualizado_em: string;
  excluido_em: string | null;
  [campo: string]: unknown;
};
export type Entrada = Record<string, unknown>;

export interface OpcoesListar {
  incluirExcluidos?: boolean;
  /** "ordem" usa a coluna `ordem`; "data" mostra os mais recentes primeiro. */
  ordem?: "ordem" | "data";
}

/** Contrato único de acesso a dados (padrão Repository). O banco real e a versão em memória o cumprem. */
export interface Repositorio<T = Registro, E = Entrada> {
  listar(opcoes?: OpcoesListar): Promise<T[]>;
  obter(id: number): Promise<T>;
  criar(entrada: E): Promise<T>;
  /** `esperado` é o `atualizado_em` que a pessoa viu; se mudou, a edição é recusada (controle otimista). */
  atualizar(id: number, entrada: Partial<E>, esperado: string): Promise<T>;
  excluir(id: number): Promise<void>;
  restaurar(id: number): Promise<void>;
  reordenar(ids: number[]): Promise<void>;
  contarOnde(campo: string, valor: unknown): Promise<number>;
  /** Itens na lixeira, os mais recentemente excluídos primeiro. */
  listarExcluidos(): Promise<T[]>;
  /** Apaga para sempre o que foi excluído antes de `corte` (ISO) e devolve quantos foram. */
  apagarDeVez(corte: string): Promise<number>;
}

/** Descrição de um recurso editável. Nomes de tabela e coluna vêm só daqui, nunca da requisição. */
export type DefRecurso = {
  tabela: string;
  colunas: string[];
  json?: string[];
  booleanos?: string[];
  unicos?: string[];
  schema: ZodType;
  entrada: ZodType;
  perfil: "editor" | "admin";
  ordenavel: boolean;
};

export const MSG_CONFLITO_VERSAO =
  "Outra pessoa alterou este item. Recarregue para ver a versão atual.";
export const MSG_CONFLITO_UNICO =
  "Já existe um item com este nome ou endereço. Mude o título ou o endereço.";

/** Hora da nova versão: sempre maior que a esperada, mesmo que o relógio não tenha avançado. */
export function proximaVersao(agora: Date, esperado: string): string {
  const iso = agora.toISOString();
  return iso > esperado ? iso : new Date(Date.parse(esperado) + 1).toISOString();
}
