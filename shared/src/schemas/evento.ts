import { z } from "zod";
import {
  dataSchema,
  publicacaoSchema,
  sistemaSchema,
  textoObrigatorio,
  textoOpcional,
} from "./comum";

export const eventoEntradaSchema = z.object({
  titulo: textoObrigatorio("Escreva o nome do evento", 160),
  data: dataSchema,
  hora: textoObrigatorio("Informe o horário", 20),
  local: textoObrigatorio("Informe o local do evento", 160),
  descricao: textoOpcional(1000),
  status: publicacaoSchema.default("publicado"),
});
export const eventoSchema = eventoEntradaSchema.extend(sistemaSchema.shape);
export type EventoEntrada = z.infer<typeof eventoEntradaSchema>;
export type Evento = z.infer<typeof eventoSchema>;
