import { z } from "zod";
import { ordemSchema, sistemaSchema, textoObrigatorio, textoOpcional } from "./comum";

export const faqEntradaSchema = z.object({
  pergunta: textoObrigatorio("Escreva a pergunta", 200),
  resposta: textoOpcional(5000),
  ordem: ordemSchema,
});
export const faqSchema = faqEntradaSchema.extend(sistemaSchema.shape);
export type FaqEntrada = z.infer<typeof faqEntradaSchema>;
export type Faq = z.infer<typeof faqSchema>;
