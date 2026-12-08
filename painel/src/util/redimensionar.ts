const MSG_NAO_ABRE = "Não foi possível abrir esta imagem. Escolha outra foto em JPG, PNG ou WebP.";

/** Reduz mantendo a proporção até o maior lado caber em `max`; nunca aumenta. */
export function calcularDimensoes(largura: number, altura: number, max: number) {
  const maior = Math.max(largura, altura);
  if (maior <= max) return { largura, altura };
  const fator = max / maior;
  return { largura: Math.round(largura * fator), altura: Math.round(altura * fator) };
}

type Tela = OffscreenCanvas | HTMLCanvasElement;

function codificar(tela: Tela, tipo: string, qualidade: number): Promise<Blob> {
  if ("convertToBlob" in tela) return tela.convertToBlob({ type: tipo, quality: qualidade });
  return new Promise((resolve, reject) =>
    tela.toBlob((b) => (b ? resolve(b) : reject(new Error(MSG_NAO_ABRE))), tipo, qualidade),
  );
}

/**
 * Prepara a foto no navegador antes do envio: lado maior de até 1920 px, em WebP.
 * Fotos de celular têm vários MB; assim o envio é rápido e o site carrega leve.
 */
export async function redimensionarImagem(
  arquivo: File,
  max = 1920,
  qualidade = 0.82,
): Promise<Blob> {
  let imagem: ImageBitmap;
  try {
    imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  } catch {
    throw new Error(MSG_NAO_ABRE);
  }
  try {
    const { largura, altura } = calcularDimensoes(imagem.width, imagem.height, max);
    const tela: Tela =
      typeof OffscreenCanvas !== "undefined"
        ? new OffscreenCanvas(largura, altura)
        : Object.assign(document.createElement("canvas"), { width: largura, height: altura });
    const contexto = tela.getContext("2d") as
      CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
    if (!contexto) throw new Error(MSG_NAO_ABRE);
    contexto.drawImage(imagem, 0, 0, largura, altura);
    const webp = await codificar(tela, "image/webp", qualidade);
    // Navegadores sem suporte a WebP devolvem PNG (grande): nesse caso usamos JPEG.
    return webp.type === "image/webp" ? webp : codificar(tela, "image/jpeg", qualidade);
  } finally {
    imagem.close?.();
  }
}
