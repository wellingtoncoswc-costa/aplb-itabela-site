import { z } from "zod";
import {
  dataSchema,
  idMidiaOpcional,
  idReferencia,
  ordemSchema,
  publicacaoSchema,
  slugSchema,
  sistemaSchema,
  textoObrigatorio,
  textoOpcional,
} from "./comum";

export const GRUPOS_DOCUMENTO = ["Publicações", "Transparência", "Legislação"] as const;

export const docCategoriaEntradaSchema = z.object({
  grupo: z.enum(GRUPOS_DOCUMENTO, { error: "Escolha o grupo da categoria" }),
  nome: textoObrigatorio("Escreva o nome da categoria", 80),
  slug: slugSchema.optional(),
  ordem: ordemSchema,
});
export const docCategoriaSchema = docCategoriaEntradaSchema
  .extend({ slug: slugSchema })
  .extend(sistemaSchema.shape);

export const documentoEntradaSchema = z.object({
  categoria_id: idReferencia("Escolha a categoria do documento"),
  numero: textoObrigatorio("Informe o número ou nome do documento", 120),
  data: dataSchema,
  descricao: textoOpcional(500),
  midia_id: idMidiaOpcional,
  status: publicacaoSchema.default("publicado"),
});
export const documentoSchema = documentoEntradaSchema.extend(sistemaSchema.shape);

export type DocCategoriaEntrada = z.infer<typeof docCategoriaEntradaSchema>;
export type DocCategoria = z.infer<typeof docCategoriaSchema>;
export type DocumentoEntrada = z.infer<typeof documentoEntradaSchema>;
export type Documento = z.infer<typeof documentoSchema>;
