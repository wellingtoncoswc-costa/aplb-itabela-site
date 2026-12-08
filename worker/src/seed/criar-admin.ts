// Cria a primeira pessoa administradora do painel e mostra uma senha provisória.
// Uso: npm run criar-admin -- --email pessoa@exemplo.com --nome "Nome Sobrenome" [--remoto]
// Sem --remoto, grava no banco local (npm run dev); com --remoto, no banco da Cloudflare.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { hashSenha } from "../infra/senha.ts";

function argumento(nome: string): string | undefined {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const aspas = (texto: string) => `'${texto.replaceAll("'", "''")}'`;

const email = argumento("email")?.trim().toLowerCase();
const nome = argumento("nome")?.trim();
const remoto = process.argv.includes("--remoto");

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !nome) {
  console.error(
    'Informe e-mail e nome: npm run criar-admin -- --email pessoa@exemplo.com --nome "Nome Sobrenome" [--remoto]',
  );
  process.exit(1);
}

const senha = randomBytes(12).toString("base64url");
const agora = new Date().toISOString();
const sql =
  "INSERT INTO usuarios (nome, email, senha_hash, perfil, ativo, criado_em, atualizado_em) VALUES " +
  `(${aspas(nome)}, ${aspas(email)}, ${aspas(await hashSenha(senha))}, 'admin', 1, ${aspas(agora)}, ${aspas(agora)})`;

execFileSync(
  "npx",
  ["wrangler", "d1", "execute", "aplb-itabela", remoto ? "--remote" : "--local", "--command", sql],
  { stdio: "inherit" },
);

console.log(`\nAdministrador criado: ${email}`);
console.log(`Senha provisória (anote agora, ela não será mostrada de novo): ${senha}`);
console.log("Entre no painel e troque a senha no primeiro acesso.");
