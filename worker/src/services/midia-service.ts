import type { Midia } from "@aplb/shared/schemas";
import { ArquivoGrande, Conflito, Invalido, NaoEncontrado } from "../erros";
import type { CachePaginas } from "../infra/cache";
import type { Relogio } from "../infra/clock";
import type { MediaStorage } from "../infra/storage";
import { contarUsos, listarMidias, obterMidia, obterMidiaPorChave } from "../repos/midias";

const MB = 1024 * 1024;
export const LIMITE_IMAGEM = 5 * MB;
export const LIMITE_PDF = 20 * MB;

type Formato = {
  tipo: Midia["tipo"];
  extensao: string;
  mime: string;
  largura?: number | null;
  altura?: number | null;
};

const ascii = (b: Uint8Array, de: number, ate: number) =>
  String.fromCharCode(...b.subarray(de, ate));
const u16be = (b: Uint8Array, i: number) => ((b[i] ?? 0) << 8) | (b[i + 1] ?? 0);
const u16le = (b: Uint8Array, i: number) => (b[i] ?? 0) | ((b[i + 1] ?? 0) << 8);
const u24le = (b: Uint8Array, i: number) => u16le(b, i) | ((b[i + 2] ?? 0) << 16);
const u32be = (b: Uint8Array, i: number) => u16be(b, i) * 65536 + u16be(b, i + 2);

/** Descobre o tipo pelo conteúdo, nunca pelo nome ou pelo que o navegador declarou. */
export function detectarFormato(b: Uint8Array): Formato | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    return { tipo: "imagem", extensao: "jpg", mime: "image/jpeg" };
  }
  if (ascii(b, 0, 8) === "\x89PNG\r\n\x1a\n") {
    return { tipo: "imagem", extensao: "png", mime: "image/png" };
  }
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP") {
    return { tipo: "imagem", extensao: "webp", mime: "image/webp" };
  }
  if (ascii(b, 0, 5) === "%PDF-") return { tipo: "pdf", extensao: "pdf", mime: "application/pdf" };
  return null;
}

/** Largura e altura lidas do cabeçalho da imagem (nulo se não der para ler). */
export function dimensoes(
  b: Uint8Array,
  extensao: string,
): { largura: number; altura: number } | null {
  let largura = 0;
  let altura = 0;
  if (extensao === "png") {
    largura = u32be(b, 16);
    altura = u32be(b, 20);
  } else if (extensao === "jpg") {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) {
        i++;
        continue;
      }
      const marcador = b[i + 1] ?? 0;
      if (marcador === 0xff) {
        i++;
        continue;
      }
      if (marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)) {
        altura = u16be(b, i + 5);
        largura = u16be(b, i + 7);
        break;
      }
      i += marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd8) ? 2 : 2 + u16be(b, i + 2);
    }
  } else if (extensao === "webp") {
    const parte = ascii(b, 12, 16);
    if (parte === "VP8 ") {
      largura = u16le(b, 26) & 0x3fff;
      altura = u16le(b, 28) & 0x3fff;
    } else if (parte === "VP8L") {
      const [b0 = 0, b1 = 0, b2 = 0, b3 = 0] = [b[21], b[22], b[23], b[24]];
      largura = 1 + (((b1 & 0x3f) << 8) | b0);
      altura = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
    } else if (parte === "VP8X") {
      largura = 1 + u24le(b, 24);
      altura = 1 + u24le(b, 27);
    }
  }
  return largura > 0 && altura > 0 ? { largura, altura } : null;
}

const hex = (bytes: Uint8Array) => [...bytes].map((x) => x.toString(16).padStart(2, "0")).join("");

/** Nome como a pessoa o enviou, sem pastas nem caracteres de controle. */
function nomeLimpo(nome: string): string {
  const base = nome.split(/[\\/]/).pop() ?? "";
  const visivel = [...base].filter((c) => c.charCodeAt(0) > 31 && c.charCodeAt(0) !== 127);
  return visivel.join("").trim().slice(0, 120) || "arquivo";
}

const pareceImagem = (nome: string, tipoDeclarado: string) =>
  /\.(jpe?g|png|webp)$/i.test(nome) || /^image\/(jpeg|png|webp)$/.test(tipoDeclarado);

export class MidiaService {
  constructor(
    private readonly db: D1Database,
    private readonly storage: MediaStorage,
    private readonly relogio: Relogio,
    private readonly cache: CachePaginas,
  ) {}

  listar(tipo?: Midia["tipo"]): Promise<Midia[]> {
    return listarMidias(this.db, tipo);
  }

  /** Guarda o arquivo no R2 e registra no banco. Enviar o mesmo arquivo de novo devolve o registro existente. */
  async enviar(arquivo: {
    nome: string;
    tipoDeclarado: string;
    dados: ArrayBuffer;
  }): Promise<{ midia: Midia; novo: boolean }> {
    const bytes = new Uint8Array(arquivo.dados);
    const nome = nomeLimpo(arquivo.nome);
    const formato = detectarFormato(bytes);

    if (!formato) {
      if (/\.pdf$/i.test(nome) || arquivo.tipoDeclarado === "application/pdf") {
        throw new Invalido(
          { arquivo: "Este arquivo não é um PDF de verdade." },
          "Este arquivo não é um PDF de verdade.",
        );
      }
      if (pareceImagem(nome, arquivo.tipoDeclarado)) {
        throw new Invalido(
          { arquivo: "Este arquivo não é uma imagem de verdade." },
          "Este arquivo não é uma imagem de verdade.",
        );
      }
      const msg = "Envie fotos em JPG, PNG ou WebP, ou documentos em PDF.";
      throw new Invalido({ arquivo: msg }, msg);
    }
    if (formato.tipo === "pdf" && bytes.length > LIMITE_PDF) {
      throw new ArquivoGrande("O PDF passa de 20 MB. Reduza o arquivo e tente de novo.");
    }
    if (formato.tipo === "imagem" && bytes.length > LIMITE_IMAGEM) {
      throw new ArquivoGrande(
        "A imagem é grande demais. Envie de novo pelo painel, que ele reduz a foto.",
      );
    }

    const resumo = new Uint8Array(await crypto.subtle.digest("SHA-256", arquivo.dados));
    const agora = this.relogio.agora();
    const mes = String(agora.getUTCMonth() + 1).padStart(2, "0");
    const chave = `${agora.getUTCFullYear()}/${mes}/${hex(resumo).slice(0, 16)}.${formato.extensao}`;

    const existente = await obterMidiaPorChave(this.db, chave);
    if (existente) return { midia: existente, novo: false };

    const medidas = formato.tipo === "imagem" ? dimensoes(bytes, formato.extensao) : null;
    await this.storage.salvar(chave, arquivo.dados, formato.mime);
    try {
      const iso = agora.toISOString();
      const r = await this.db
        .prepare(
          "INSERT INTO midias (chave_r2, tipo, nome_original, tamanho, largura, altura, criado_em, atualizado_em) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(
          chave,
          formato.tipo,
          nome,
          bytes.length,
          medidas?.largura ?? null,
          medidas?.altura ?? null,
          iso,
          iso,
        )
        .run();
      const midia = await obterMidia(this.db, Number(r.meta.last_row_id));
      if (!midia) throw new Error("Mídia gravada mas não encontrada");
      return { midia, novo: true };
    } catch (erro) {
      await this.storage.remover(chave);
      throw erro;
    }
  }

  async remover(id: number): Promise<void> {
    const midia = await obterMidia(this.db, id);
    if (!midia)
      throw new NaoEncontrado("Não encontramos este arquivo. Ele pode ter sido removido.");
    const usos = await contarUsos(this.db, id, midia.chave_r2);
    if (usos > 0) {
      throw new Conflito(
        `Este arquivo está em uso em ${usos} ${usos === 1 ? "lugar" : "lugares"}.`,
      );
    }
    await this.db.prepare("DELETE FROM midias WHERE id = ?").bind(id).run();
    await this.storage.remover(midia.chave_r2);
    await this.cache.purgarTudo();
  }
}
