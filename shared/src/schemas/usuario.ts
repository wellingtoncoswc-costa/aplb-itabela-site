import { z } from "zod";
import { sistemaSchema, textoObrigatorio } from "./comum";

export const PERFIS = ["admin", "editor"] as const;

export const usuarioEntradaSchema = z.object({
  nome: textoObrigatorio("Escreva o nome da pessoa", 120),
  email: z.email({ error: "Confira o e-mail digitado" }),
  perfil: z.enum(PERFIS, { error: "Escolha o perfil: Administrador ou Editor" }),
  ativo: z.boolean().default(true),
  senha: z.string().min(10, "Use pelo menos 10 caracteres").optional(),
});
export const usuarioSchema = usuarioEntradaSchema.omit({ senha: true }).extend(sistemaSchema.shape);
export type Perfil = (typeof PERFIS)[number];
export type UsuarioEntrada = z.infer<typeof usuarioEntradaSchema>;
export type Usuario = z.infer<typeof usuarioSchema>;
