import type { DefRecurso, Entrada, Registro } from "./repositorio";

const aspas = (nome: string) => `"${nome}"`;

export function listaColunas(def: DefRecurso): string {
  return ["id", ...def.colunas, "criado_em", "atualizado_em", "excluido_em"].map(aspas).join(", ");
}

export const tabela = (def: DefRecurso): string => aspas(def.tabela);
export const coluna = aspas;

/** Converte a linha do SQLite (0/1 e texto JSON) no objeto que o resto do código usa. */
export function deLinha(def: DefRecurso, linha: Record<string, unknown>): Registro {
  const r: Record<string, unknown> = { ...linha };
  for (const c of def.booleanos ?? []) r[c] = Boolean(r[c]);
  for (const c of def.json ?? []) {
    const v = r[c];
    if (typeof v === "string") r[c] = JSON.parse(v);
  }
  return r as Registro;
}

export function paraBanco(def: DefRecurso, nome: string, valor: unknown): unknown {
  if (valor === undefined || valor === null) return null;
  if (def.booleanos?.includes(nome)) return valor ? 1 : 0;
  if (def.json?.includes(nome)) return JSON.stringify(valor);
  return valor;
}

/** Só as colunas declaradas na definição e presentes na entrada; o resto é ignorado. */
export function colunasPresentes(def: DefRecurso, entrada: Entrada): string[] {
  return def.colunas.filter((c) => c in entrada && entrada[c] !== undefined);
}
