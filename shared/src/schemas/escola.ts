import { z } from "zod";
import { ordemSchema, sistemaSchema, textoObrigatorio, textoOpcional } from "./comum";

export const escolaEntradaSchema = z.object({
  escola: textoObrigatorio("Escreva o nome da escola", 160),
  bairro: textoOpcional(120),
  representante: textoObrigatorio("Escreva o nome do representante", 120),
  ordem: ordemSchema,
});
export const escolaSchema = escolaEntradaSchema.extend(sistemaSchema.shape);
export type EscolaEntrada = z.infer<typeof escolaEntradaSchema>;
export type Escola = z.infer<typeof escolaSchema>;
