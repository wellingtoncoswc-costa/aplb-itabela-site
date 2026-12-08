import { z } from "zod";
import { idMidiaOpcional, ordemSchema, sistemaSchema, textoObrigatorio } from "./comum";

export const membroDiretoriaEntradaSchema = z.object({
  nome: textoObrigatorio("Escreva o nome da pessoa", 120),
  cargo: textoObrigatorio("Escreva o cargo", 120),
  foto_midia_id: idMidiaOpcional,
  ordem: ordemSchema,
});
export const membroDiretoriaSchema = membroDiretoriaEntradaSchema.extend(sistemaSchema.shape);
export type MembroDiretoriaEntrada = z.infer<typeof membroDiretoriaEntradaSchema>;
export type MembroDiretoria = z.infer<typeof membroDiretoriaSchema>;
