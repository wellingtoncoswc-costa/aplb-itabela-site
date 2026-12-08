import { gravarChave, lerChave } from "../repos/config";
import type { Relogio } from "./clock";

/**
 * Cache das páginas públicas na borda da Cloudflare. A versão do cache fica no banco e entra na chave:
 * publicar algo aumenta a versão e todas as páginas antigas deixam de ser encontradas (purga instantânea).
 */
export class CachePaginas {
  constructor(
    private readonly db: D1Database,
    private readonly relogio: Relogio,
    private readonly cache: Cache | null = typeof caches === "undefined" ? null : caches.default,
  ) {}

  async obter(url: URL): Promise<Response | undefined> {
    if (!this.cache) return undefined;
    return this.cache.match(await this.chave(url));
  }

  async guardar(url: URL, resposta: Response): Promise<void> {
    if (!this.cache) return;
    await this.cache.put(await this.chave(url), resposta);
  }

  async purgarTudo(): Promise<void> {
    const atual = Number((await lerChave(this.db, "cache_versao")) ?? "0");
    await gravarChave(this.db, "cache_versao", String(atual + 1), this.relogio);
  }

  private async chave(url: URL): Promise<Request> {
    const versao = (await lerChave(this.db, "cache_versao")) ?? "0";
    return new Request(`https://cache.interno/v${versao}${url.pathname}${url.search}`);
  }
}
