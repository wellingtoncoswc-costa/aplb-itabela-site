import type { Relogio } from "../infra/clock";

/** Registro de tentativas (envio de formulário, login) para aplicar limites por IP ou e-mail. */
export class Tentativas {
  constructor(
    private readonly db: D1Database,
    private readonly relogio: Relogio,
  ) {}

  async contar(tipo: string, chave: string, janelaMs: number): Promise<number> {
    const desde = new Date(this.relogio.agora().getTime() - janelaMs).toISOString();
    const linha = await this.db
      .prepare("SELECT COUNT(*) AS n FROM tentativas WHERE tipo = ? AND chave = ? AND em > ?")
      .bind(tipo, chave, desde)
      .first<{ n: number }>();
    return linha?.n ?? 0;
  }

  async registrar(tipo: string, chave: string): Promise<void> {
    await this.db
      .prepare("INSERT INTO tentativas (tipo, chave, em) VALUES (?, ?, ?)")
      .bind(tipo, chave, this.relogio.agora().toISOString())
      .run();
  }

  async limpar(tipo: string, chave: string): Promise<void> {
    await this.db
      .prepare("DELETE FROM tentativas WHERE tipo = ? AND chave = ?")
      .bind(tipo, chave)
      .run();
  }

  /** Apaga registros mais antigos que a janela (rotina diária). */
  async purgarAntigas(janelaMs: number): Promise<void> {
    const antes = new Date(this.relogio.agora().getTime() - janelaMs).toISOString();
    await this.db.prepare("DELETE FROM tentativas WHERE em <= ?").bind(antes).run();
  }
}
