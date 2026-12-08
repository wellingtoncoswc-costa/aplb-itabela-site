import { ErroApp, LimiteExcedido } from "../erros";
import type { Relogio } from "../infra/clock";
import { conferirSenha, hashSenha } from "../infra/senha";
import type { Credenciais, Sessoes, UsuarioSessao } from "../repos/auth";
import type { Tentativas } from "../repos/tentativas";

export const VALIDADE_SESSAO_S = 7 * 24 * 3600;
const JANELA_LOGIN_MS = 15 * 60 * 1000;
const MAX_ERROS_POR_EMAIL = 5;
const MAX_ERROS_POR_IP = 20;

const paraHex = (bytes: ArrayBuffer): string =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** O banco guarda só o hash do token: quem lê a tabela não consegue usar uma sessão. */
async function hashDoToken(token: string): Promise<string> {
  return paraHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
}

function novoToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

// Hash descartável: pessoas inexistentes gastam o mesmo tempo que as existentes (evita descobrir e-mails pelo tempo).
let hashFalso: Promise<string> | undefined;

export class AuthService {
  constructor(
    private readonly credenciais: Credenciais,
    private readonly sessoes: Sessoes,
    private readonly tentativas: Tentativas,
    private readonly relogio: Relogio,
  ) {}

  async entrar(
    emailBruto: string,
    senha: string,
    ip: string,
  ): Promise<{ token: string; usuario: UsuarioSessao }> {
    const email = emailBruto.trim().toLowerCase();
    const chaveEmail = `email:${email}`;
    const chaveIp = `ip:${ip}`;

    const bloqueado =
      (await this.tentativas.contar("login", chaveEmail, JANELA_LOGIN_MS)) >= MAX_ERROS_POR_EMAIL ||
      (await this.tentativas.contar("login", chaveIp, JANELA_LOGIN_MS)) >= MAX_ERROS_POR_IP;
    if (bloqueado) throw new LimiteExcedido("Muitas tentativas. Tente de novo em 15 minutos.");

    const credencial = await this.credenciais.porEmail(email);
    hashFalso ??= hashSenha("senha-descartavel");
    const senhaConfere = await conferirSenha(senha, credencial?.senha_hash || (await hashFalso));

    if (!credencial || !credencial.ativo || !senhaConfere) {
      await this.tentativas.registrar("login", chaveEmail);
      await this.tentativas.registrar("login", chaveIp);
      throw new ErroApp(401, "E-mail ou senha incorretos");
    }

    await this.tentativas.limpar("login", chaveEmail);
    const token = novoToken();
    const expira = new Date(
      this.relogio.agora().getTime() + VALIDADE_SESSAO_S * 1000,
    ).toISOString();
    await this.sessoes.criar(await hashDoToken(token), credencial.id, expira);
    const { id, nome, perfil } = credencial;
    return { token, usuario: { id, nome, email: credencial.email, perfil } };
  }

  async usuarioDoToken(token: string): Promise<UsuarioSessao | null> {
    if (!token) return null;
    return this.sessoes.usuarioDe(await hashDoToken(token));
  }

  async sair(token: string): Promise<void> {
    if (token) await this.sessoes.apagar(await hashDoToken(token));
  }

  /** Encerra as sessões de uma pessoa (ao trocar a senha ou quando o administrador pede). */
  async encerrarSessoes(usuarioId: number, tokenAtual?: string): Promise<void> {
    await this.sessoes.apagarDoUsuario(
      usuarioId,
      tokenAtual ? await hashDoToken(tokenAtual) : undefined,
    );
  }
}
