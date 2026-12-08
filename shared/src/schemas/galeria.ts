import { z } from "zod";
import {
  dataSchema,
  idMidiaOpcional,
  idReferencia,
  ordemSchema,
  slugSchema,
  sistemaSchema,
  textoObrigatorio,
  textoOpcional,
} from "./comum";

export const albumEntradaSchema = z.object({
  titulo: textoObrigatorio("Escreva o título do álbum", 120),
  slug: slugSchema.optional(),
  data: dataSchema,
  capa_midia_id: idMidiaOpcional,
});
export const albumSchema = albumEntradaSchema
  .extend({ slug: slugSchema })
  .extend(sistemaSchema.shape);

export const fotoEntradaSchema = z.object({
  album_id: idReferencia("Escolha o álbum"),
  midia_id: idReferencia("Escolha a foto"),
  legenda: textoOpcional(200),
  ordem: ordemSchema,
});
export const fotoSchema = fotoEntradaSchema.extend(sistemaSchema.shape);

export type AlbumEntrada = z.infer<typeof albumEntradaSchema>;
export type Album = z.infer<typeof albumSchema>;
export type FotoEntrada = z.infer<typeof fotoEntradaSchema>;
export type Foto = z.infer<typeof fotoSchema>;
