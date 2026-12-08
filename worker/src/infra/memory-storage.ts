import type { MediaStorage } from "./storage";

export class MemoriaStorage implements MediaStorage {
  private readonly objetos = new Map<string, { dados: ArrayBuffer; tipo: string }>();

  async salvar(chave: string, dados: ArrayBuffer, tipo: string): Promise<void> {
    this.objetos.set(chave, { dados, tipo });
  }

  async obter(chave: string): Promise<{ corpo: ReadableStream; tipo: string } | null> {
    const o = this.objetos.get(chave);
    if (!o) return null;
    const corpo = new Response(o.dados).body;
    return corpo ? { corpo, tipo: o.tipo } : null;
  }

  async remover(chave: string): Promise<void> {
    this.objetos.delete(chave);
  }

  existe(chave: string): boolean {
    return this.objetos.has(chave);
  }
}
