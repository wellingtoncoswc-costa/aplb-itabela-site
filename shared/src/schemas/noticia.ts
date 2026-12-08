import { z } from "zod";
import {
  idMidiaOpcional,
  slugSchema,
  sistemaSchema,
  statusSchema,
  textoObrigatorio,
  textoOpcional,
} from "./comum";

const noticiaBase = z.object({
  titulo: textoObrigatorio(
    "Coloque um título para a notícia",
    160,
    "O título pode ter no máximo 160 caracteres",
  ),
  slug: slugSchema.optional(),
  resumo: textoOpcional(300),
  corpo: textoOpcional(50000),
  capa_midia_id: idMidiaOpcional,
  categoria: textoObrigatorio("Escolha uma categoria", 60),
  destaque: z.boolean().default(false),
  status: statusSchema.default("rascunho"),
  publicar_em: z.string().nullable().default(null),
});

export const noticiaEntradaSchema = noticiaBase.refine(
  (n) => n.status !== "agendado" || (n.publicar_em !== null && n.publicar_em !== ""),
  { path: ["publicar_em"], message: "Escolha a data e a hora da publicação" },
);

export const noticiaSchema = noticiaBase
  .extend({ slug: slugSchema, autor_id: z.number().int().nullable() })
  .extend(sistemaSchema.shape);

export type NoticiaEntrada = z.infer<typeof noticiaEntradaSchema>;
export type Noticia = z.infer<typeof noticiaSchema>;
