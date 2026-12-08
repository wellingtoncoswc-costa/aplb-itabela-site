/* global console, process, URL */
// Confere a documentação: todo documento prometido existe e todo link relativo dos .md aponta para um arquivo real.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(fileURLToPath(new URL("../", import.meta.url)));

const OBRIGATORIOS = [
  "README.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
  "docs/arquitetura.md",
  "docs/modelo-de-dados.md",
  "docs/api.md",
  "docs/padroes-de-codigo.md",
  "docs/desenvolvimento.md",
  "docs/deploy.md",
  "docs/seguranca.md",
  "docs/manual-do-painel.md",
  "docs/adr/0001-worker-unico.md",
  "docs/adr/0002-templates-compartilhados.md",
  "docs/adr/0003-d1-e-r2.md",
  "docs/adr/0004-painel-com-previa.md",
];

const IGNORAR = new Set(["node_modules", "dist", ".git", ".superpowers", ".wrangler"]);

function listarMd(pasta) {
  const achados = [];
  for (const nome of readdirSync(pasta)) {
    if (IGNORAR.has(nome)) continue;
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) achados.push(...listarMd(caminho));
    else if (nome.endsWith(".md")) achados.push(caminho);
  }
  return achados;
}

const problemas = [];
for (const rel of OBRIGATORIOS) {
  if (!existsSync(join(raiz, rel))) problemas.push(`Falta o documento ${rel}`);
}

const LINK = /\[[^\]]*\]\(([^)\s]+)\)/g;
for (const arquivo of listarMd(raiz)) {
  const texto = readFileSync(arquivo, "utf8").replace(/```[\s\S]*?```/g, "");
  for (const [, alvo] of texto.matchAll(LINK)) {
    if (/^(https?:|mailto:|#)/.test(alvo)) continue;
    const semAncora = alvo.split("#")[0];
    if (!semAncora) continue;
    if (!existsSync(resolve(dirname(arquivo), semAncora))) {
      problemas.push(`${arquivo.slice(raiz.length + 1)}: link quebrado → ${alvo}`);
    }
  }
}

if (problemas.length > 0) {
  console.error(problemas.join("\n"));
  process.exit(1);
}
console.log(`Documentação ok (${OBRIGATORIOS.length} documentos, links conferidos).`);
