import type { Relogio } from "../infra/clock";

export type Perfil = "admin" | "editor";
export type UsuarioSessao = { id: number; nome: string; email: string; perfil: Perfil };
export type Credencial = UsuarioSessao & { ativo: boolean; senha_hash: string };

/** Acesso às credenciais (a senha nunca sai daqui para o resto da aplicação). */
export class Credenciais {
  constructor(private readonly db: D1Database) {}

  async porEmail(email: string): Promise<Credencial | null> {
    const l = await this.db
      .prepare(
        "SELECT id, nome, email, perfil, ativo, senha_hash FROM usuarios WHERE email = ? AND excluido_em IS NULL",
      )
      .bind(email)
      .first<Omit<Credencial, "ativo"> & { ativo: number }>();
    return l ? { ...l, ativo: l.ativo === 1 } : null;
  }

  async definirSenha(usuarioId: number, hash: string): Promise<void> {
    await this.db
      .prepare("UPDATE usuarios SET senha_hash = ? WHERE id = ?")
      .bind(hash, usuarioId)
      .run();
  }
}

export class Sessoes {
  constructor(
    private readonly db: D1Database,
    private readonly relogio: Relogio,
  ) {}

  async criar(idHash: string, usuarioId: number, expiraEm: string): Promise<void> {
    await this.db
      .prepare("INSERT INTO sessoes (id, usuario_id, expira_em, criado_em) VALUES (?, ?, ?, ?)")
      .bind(idHash, usuarioId, expiraEm, this.relogio.agora().toISOString())
      .run();
  }

  async usuarioDe(idHash: string): Promise<UsuarioSessao | null> {
    return this.db
      .prepare(
        "SELECT u.id, u.nome, u.email, u.perfil FROM sessoes s JOIN usuarios u ON u.id = s.usuario_id " +
          "WHERE s.id = ? AND s.expira_em > ? AND u.ativo = 1 AND u.excluido_em IS NULL",
      )
      .bind(idHash, this.relogio.agora().toISOString())
      .first<UsuarioSessao>();
  }

  async apagar(idHash: string): Promise<void> {
    await this.db.prepare("DELETE FROM sessoes WHERE id = ?").bind(idHash).run();
  }

  /** Encerra todas as sessões da pessoa, menos (opcionalmente) a atual. */
  async apagarDoUsuario(usuarioId: number, exceto?: string): Promise<void> {
    await this.db
      .prepare("DELETE FROM sessoes WHERE usuario_id = ? AND id <> ?")
      .bind(usuarioId, exceto ?? "")
      .run();
  }

  async purgarExpiradas(): Promise<void> {
    await this.db
      .prepare("DELETE FROM sessoes WHERE expira_em <= ?")
      .bind(this.relogio.agora().toISOString())
      .run();
  }
}
