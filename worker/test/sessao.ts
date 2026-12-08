import { env } from "cloudflare:workers";
import { hashSenha } from "../src/infra/senha";

let hash: string | null = null;

/** Cria uma pessoa e uma sessão válida; devolve o valor do cookie `sessao`. */
export async function criarSessao(
  agoraIso: string,
  email: string,
  perfil: "admin" | "editor",
): Promise<string> {
  hash ??= await hashSenha("uma-senha-bem-longa-2026");
  const r = await env.DB.prepare(
    "INSERT INTO usuarios (nome, email, senha_hash, perfil, ativo, criado_em, atualizado_em) VALUES (?, ?, ?, ?, 1, ?, ?)",
  )
    .bind(`Pessoa ${perfil}`, email, hash, perfil, agoraIso, agoraIso)
    .run();
  const token = `token-${perfil}-${Math.random().toString(36).slice(2)}-xxxxxxxxxxxxxxxxxxxxxxxx`;
  const id = [
    ...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))),
  ]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  await env.DB.prepare(
    "INSERT INTO sessoes (id, usuario_id, expira_em, criado_em) VALUES (?, ?, ?, ?)",
  )
    .bind(id, Number(r.meta.last_row_id), "2027-12-31T00:00:00.000Z", agoraIso)
    .run();
  return token;
}
