import { type Config, configEntradaSchema } from "@aplb/shared/schemas";
import { Conflito, Invalido } from "../erros";
import type { CachePaginas } from "../infra/cache";
import type { Relogio } from "../infra/clock";
import { gravarChave, lerConfigSite } from "../repos/config";
import { semear } from "../seed/semente";
import type { Repos } from "./site-service";

export type Resumo = {
  mensagensNaoLidas: number;
  noticiasRascunho: number;
  proximosEventos: number;
};

/** Informações da tela inicial do painel, configurações do site e carga inicial. */
export class PainelService {
  constructor(
    private readonly repos: Repos,
    private readonly db: D1Database,
    private readonly relogio: Relogio,
    private readonly cache: CachePaginas,
  ) {}

  async resumo(): Promise<Resumo> {
    const hoje = this.relogio.agora().toISOString().slice(0, 10);
    const [mensagensNaoLidas, noticiasRascunho, eventos] = await Promise.all([
      this.repos.mensagens.contarOnde("lida", false),
      this.repos.noticias.contarOnde("status", "rascunho"),
      this.repos.eventos.listar(),
    ]);
    const proximosEventos = eventos.filter(
      (e) => e["status"] === "publicado" && String(e["data"]) >= hoje,
    ).length;
    return { mensagensNaoLidas, noticiasRascunho, proximosEventos };
  }

  lerConfig(): Promise<Config> {
    return lerConfigSite(this.db);
  }

  async gravarConfig(corpo: unknown): Promise<Config> {
    const lido = configEntradaSchema.safeParse(corpo ?? {});
    if (!lido.success) {
      const campos: Record<string, string> = {};
      for (const p of lido.error.issues) campos[p.path.join(".")] ??= p.message;
      throw new Invalido(campos, lido.error.issues[0]?.message);
    }
    await gravarChave(this.db, "site", JSON.stringify(lido.data), this.relogio);
    await this.cache.purgarTudo();
    return lido.data;
  }

  /** Preenche o site com o conteúdo de exemplo. Só roda com o menu vazio (site recém-criado). */
  async carregarSemente(): Promise<void> {
    const itens = await this.repos.menu.listar({ incluirExcluidos: true });
    if (itens.length > 0) {
      throw new Conflito("O site já tem conteúdo. A carga inicial só roda com o site vazio.");
    }
    await semear(this.db, this.relogio);
    await this.cache.purgarTudo();
  }
}
