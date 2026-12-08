import { afterEach, describe, expect, it, vi } from "vitest";
import { calcularDimensoes, redimensionarImagem } from "../src/util/redimensionar";

afterEach(() => vi.unstubAllGlobals());

describe("calcularDimensoes", () => {
  it("reduz mantendo a proporção até o maior lado chegar a 1920", () => {
    expect(calcularDimensoes(4000, 3000, 1920)).toEqual({ largura: 1920, altura: 1440 });
    expect(calcularDimensoes(3000, 4000, 1920)).toEqual({ largura: 1440, altura: 1920 });
  });

  it("não aumenta fotos que já são menores", () => {
    expect(calcularDimensoes(800, 600, 1920)).toEqual({ largura: 800, altura: 600 });
  });
});

describe("redimensionarImagem", () => {
  function simularNavegador(largura: number, altura: number) {
    const desenhos: number[][] = [];
    const tela = { largura: 0, altura: 0, opcoes: null as unknown };
    class FalsoOffscreenCanvas {
      constructor(
        public width: number,
        public height: number,
      ) {
        tela.largura = width;
        tela.altura = height;
      }
      getContext() {
        return { drawImage: (_i: unknown, ...a: number[]) => desenhos.push(a) };
      }
      async convertToBlob(opcoes: { type: string; quality: number }) {
        tela.opcoes = opcoes;
        return new Blob(["x"], { type: opcoes.type });
      }
    }
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => ({ width: largura, height: altura, close: vi.fn() })),
    );
    vi.stubGlobal("OffscreenCanvas", FalsoOffscreenCanvas);
    return { tela, desenhos };
  }

  it("devolve WebP de 1920×1440 para uma foto de 4000×3000", async () => {
    const { tela, desenhos } = simularNavegador(4000, 3000);
    const blob = await redimensionarImagem(new File(["x"], "foto.jpg", { type: "image/jpeg" }));
    expect(blob.type).toBe("image/webp");
    expect(tela).toMatchObject({
      largura: 1920,
      altura: 1440,
      opcoes: { type: "image/webp", quality: 0.82 },
    });
    expect(desenhos[0]).toEqual([0, 0, 1920, 1440]);
  });

  it("aceita limite e qualidade diferentes", async () => {
    const { tela } = simularNavegador(4000, 3000);
    await redimensionarImagem(new File(["x"], "foto.png", { type: "image/png" }), 1000, 0.5);
    expect(tela).toMatchObject({ largura: 1000, altura: 750, opcoes: { quality: 0.5 } });
  });

  it("explica quando o arquivo não pode ser aberto como imagem", async () => {
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => Promise.reject(new Error("bad"))),
    );
    await expect(redimensionarImagem(new File(["x"], "a.jpg"))).rejects.toThrow(
      "Não foi possível abrir esta imagem. Escolha outra foto em JPG, PNG ou WebP.",
    );
  });
});
