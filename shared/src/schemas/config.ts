import { z } from "zod";
import { textoOpcional } from "./comum";

export const linkUtilSchema = z.object({
  rotulo: z.string().trim().min(1, "Escreva o nome do link"),
  url: z.string().trim().min(1, "Informe o endereço do link"),
});

export const configSchema = z.object({
  nome_nucleo: textoOpcional(120).default("Núcleo Itabela"),
  endereco: textoOpcional(200),
  cep: textoOpcional(20),
  telefone: textoOpcional(30),
  horario: textoOpcional(120),
  email: textoOpcional(160),
  email_aviso: textoOpcional(160),
  whatsapp: textoOpcional(30),
  instagram: textoOpcional(200),
  facebook: textoOpcional(200),
  links_uteis: z.array(linkUtilSchema).default([]),
  texto_rodape: textoOpcional(200),
});
export const configEntradaSchema = configSchema;
export type Config = z.infer<typeof configSchema>;
export type ConfigEntrada = Config;
