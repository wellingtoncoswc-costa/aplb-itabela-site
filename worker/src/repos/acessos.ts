import type { Relogio } from "../infra/clock";

/** Trilha de quem abriu pedidos de filiação (dados pessoais). */
export class Acessos {
  constructor(
    private readonly db: D1Database,
    private readonly relogio: Relogio,
  ) {}

  async registrar(mensagemId: number, usuarioId: number): Promise<void> {
    await this.db
      .prepare("INSERT INTO acessos_mensagens (mensagem_id, usuario_id, em) VALUES (?, ?, ?)")
      .bind(mensagemId, usuarioId, this.relogio.agora().toISOString())
      .run();
  }
}
