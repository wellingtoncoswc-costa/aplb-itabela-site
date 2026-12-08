import { z } from "zod";
import { ordemSchema, sistemaSchema, textoObrigatorio } from "./comum";

export const ICONES_ATALHO = [
  "filiese",
  "convocacoes",
  "transparencia",
  "legislacao",
  "duvidas",
  "contato",
  "noticias",
  "agenda",
  "documentos",
  "galeria",
] as const;

export const atalhoEntradaSchema = z.object({
  rotulo: textoObrigatorio("Escreva o nome do atalho", 40),
  link: textoObrigatorio("Informe para onde o atalho leva", 300),
  icone: z.enum(ICONES_ATALHO, { error: "Escolha um ícone" }).default("contato"),
  ordem: ordemSchema,
});
export const atalhoSchema = atalhoEntradaSchema.extend(sistemaSchema.shape);
export type AtalhoEntrada = z.infer<typeof atalhoEntradaSchema>;
export type Atalho = z.infer<typeof atalhoSchema>;
