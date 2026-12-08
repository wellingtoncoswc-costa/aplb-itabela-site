import { z } from "zod";

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const slugSchema = z.string().regex(SLUG_REGEX, "Use só letras minúsculas, números e hífen");

/** Transforma um título em endereço de página: sem acentos, minúsculas, com hífens. */
export function slugify(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const statusSchema = z.enum(["rascunho", "publicado", "agendado"]);
export const publicacaoSchema = z.enum(["rascunho", "publicado"]);

export const dataSchema = z
  .string({ error: "Escolha uma data válida" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha uma data válida");

export const textoObrigatorio = (vazio: string, max = 500, maxMsg?: string) =>
  z
    .string({ error: vazio })
    .trim()
    .min(1, vazio)
    .max(max, maxMsg ?? `Use no máximo ${max} caracteres`);

export const textoOpcional = (max = 2000) =>
  z.string().trim().max(max, `Use no máximo ${max} caracteres`).default("");

export const idReferencia = (mensagem: string) =>
  z.number({ error: mensagem }).int(mensagem).positive(mensagem);

export const idMidiaOpcional = z.number().int().positive().nullable().default(null);

export const ordemSchema = z.number().int().default(0);

/** Campos que o servidor preenche em todo registro. */
export const sistemaSchema = z.object({
  id: z.number().int(),
  criado_em: z.string(),
  atualizado_em: z.string(),
  excluido_em: z.string().nullable(),
});
