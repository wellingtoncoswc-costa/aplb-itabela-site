import { z } from "zod";
import { textoObrigatorio, textoOpcional } from "./comum";

export const TIPOS_MENSAGEM = ["contato", "filiacao"] as const;

const mensagemPublicaBase = z.object({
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

/** O formulário de filiação e o de contato pedem campos diferentes; o servidor confere cada um. */
export const mensagemPublicaEntradaSchema = mensagemPublicaBase.superRefine((m, ctx) => {
  const falta = (campo: "escola" | "situacao" | "assunto" | "mensagem", mensagem: string) => {
    if (m[campo] === "") ctx.addIssue({ code: "custom", path: [campo], message: mensagem });
  };
  if (m.tipo === "filiacao") {
    falta("escola", "Escolha a escola onde trabalha");
    falta("situacao", "Escolha a situação: ativo ou aposentado");
  } else {
    falta("assunto", "Escolha o assunto");
    falta("mensagem", "Escreva a mensagem");
  }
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
