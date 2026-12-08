import { z } from "zod";

export const midiaSchema = z.object({
  id: z.number().int(),
  chave_r2: z.string(),
  tipo: z.enum(["imagem", "pdf"]),
  nome_original: z.string(),
  tamanho: z.number().int().nonnegative(),
  largura: z.number().int().nullable(),
  altura: z.number().int().nullable(),
  criado_em: z.string(),
  atualizado_em: z.string().optional(),
  excluido_em: z.string().nullable().optional(),
});
export type Midia = z.infer<typeof midiaSchema>;
