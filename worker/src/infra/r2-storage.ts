import type { MediaStorage } from "./storage";

export class R2Storage implements MediaStorage {
  constructor(private readonly bucket: R2Bucket) {}

  async salvar(chave: string, dados: ArrayBuffer, tipo: string): Promise<void> {
    await this.bucket.put(chave, dados, { httpMetadata: { contentType: tipo } });
  }

  async obter(chave: string): Promise<{ corpo: ReadableStream; tipo: string } | null> {
    const objeto = await this.bucket.get(chave);
    if (!objeto) return null;
    return {
      corpo: objeto.body,
      tipo: objeto.httpMetadata?.contentType ?? "application/octet-stream",
    };
  }

  async remover(chave: string): Promise<void> {
    await this.bucket.delete(chave);
  }
}
