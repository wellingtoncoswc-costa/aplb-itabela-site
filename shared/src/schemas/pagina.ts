import { z } from "zod";
import { slugSchema, sistemaSchema, textoObrigatorio, textoOpcional } from "./comum";

export const paginaEntradaSchema = z.object({
  slug: slugSchema.optional(),
  titulo: textoObrigatorio("Escreva o título da página", 160),
  corpo: textoOpcional(50000),
});
export const paginaSchema = paginaEntradaSchema
  .extend({ slug: slugSchema })
  .extend(sistemaSchema.shape);
export type PaginaEntrada = z.infer<typeof paginaEntradaSchema>;
export type Pagina = z.infer<typeof paginaSchema>;
