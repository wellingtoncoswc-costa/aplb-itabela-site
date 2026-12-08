import { z } from "zod";
import { ordemSchema, sistemaSchema, textoObrigatorio, textoOpcional } from "./comum";

export const ESTILOS_BANNER = ["grafite", "vermelho", "claro"] as const;

export const bannerEntradaSchema = z.object({
  etiqueta: textoOpcional(60),
  titulo: textoObrigatorio("Escreva o título do banner", 100),
  texto: textoOpcional(240),
  botao_texto: textoOpcional(40),
  botao_link: textoOpcional(300),
  estilo: z.enum(ESTILOS_BANNER, { error: "Escolha um dos três estilos" }).default("grafite"),
  ordem: ordemSchema,
  ativo: z.boolean().default(true),
});
export const bannerSchema = bannerEntradaSchema.extend(sistemaSchema.shape);
export type BannerEntrada = z.infer<typeof bannerEntradaSchema>;
export type Banner = z.infer<typeof bannerSchema>;
