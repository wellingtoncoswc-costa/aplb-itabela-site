import { z } from "zod";
import { textoObrigatorio, textoOpcional } from "./comum";

export const TIPOS_MENSAGEM = ["contato", "filiacao"] as const;

export const mensagemPublicaEntradaSchema = z.object({
  tipo: z.enum(TIPOS_MENSAGEM),
  nome: textoObrigatorio("Digite seu nome", 120),
  email: z.email({ error: "Confira o e-mail digitado" }),
  telefone: textoObrigatorio("Informe um telefone ou WhatsApp para retorno", 30),
  escola: textoOpcional(160),
  situacao: textoOpcional(30),
  assunto: textoOpcional(80),
  mensagem: textoOpcional(3000),
  consentimento: z.literal(true, { error: "É preciso concordar com o uso dos dados" }),
  turnstile: z.string().default(""),
});

export const mensagemSchema = z.object({
  id: z.number().int(),
  tipo: z.enum(TIPOS_MENSAGEM),
  dados: z.record(z.string(), z.unknown()),
  lida: z.boolean(),
  criado_em: z.string(),
  atualizado_em: z.string(),
  excluido_em: z.string().nullable(),
});

export type MensagemPublicaEntrada = z.infer<typeof mensagemPublicaEntradaSchema>;
export type Mensagem = z.infer<typeof mensagemSchema>;
