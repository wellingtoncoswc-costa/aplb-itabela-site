/* global URL, console */
// Monta a pasta `dist/` que o Cloudflare serve como arquivos estáticos:
//   dist/assets/  logo e fontes do site (vêm de shared/assets)
//   dist/painel/  aplicativo do painel já compilado (vem de painel/dist, quando existir)
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const raiz = fileURLToPath(new URL("../", import.meta.url));
const dist = `${raiz}dist`;

rmSync(dist, { recursive: true, force: true });
mkdirSync(`${dist}/assets`, { recursive: true });
cpSync(`${raiz}shared/assets`, `${dist}/assets`, { recursive: true });
if (existsSync(`${raiz}painel/dist`))
  cpSync(`${raiz}painel/dist`, `${dist}/painel`, { recursive: true });
console.log("dist/ montada");
