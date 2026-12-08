import { z } from "zod";
import { ordemSchema, sistemaSchema, textoObrigatorio, textoOpcional } from "./comum";

export const itemMenuEntradaSchema = z.object({
  rotulo: textoObrigatorio("Escreva o nome do item do menu", 60),
  link: textoOpcional(300),
  pai_id: z.number().int().positive().nullable().default(null),
  ordem: ordemSchema,
});
export const itemMenuSchema = itemMenuEntradaSchema.extend(sistemaSchema.shape);
export type ItemMenuEntrada = z.infer<typeof itemMenuEntradaSchema>;
export type ItemMenu = z.infer<typeof itemMenuSchema>;
