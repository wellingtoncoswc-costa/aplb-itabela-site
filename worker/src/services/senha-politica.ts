import { SENHAS_COMUNS } from "../seed/senhas-comuns";

const semAcento = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Dígitos em sequência (123456…, 987654…) ou um caractere repetido. */
function ehSequencia(s: string): boolean {
  if (/^(.)\1+$/.test(s)) return true;
  if (!/^\d+$/.test(s)) return false;
  const passos = [...s].map((c, i, a) => (i === 0 ? 0 : Number(c) - Number(a[i - 1])));
  return passos.slice(1).every((p) => p === 1 || p === -1 || p === -9);
}

/** Devolve a mensagem para a pessoa, ou nulo quando a senha serve. */
export function validarSenha(senha: string, contexto: { email: string }): string | null {
  if (senha.length < 10) return "Use pelo menos 10 caracteres";
  const s = semAcento(senha);
  if (s.includes("aplb") || s.includes("itabela")) {
    return "A senha não pode conter o nome do sindicato ou da cidade";
  }
  if (SENHAS_COMUNS.has(s) || ehSequencia(s) || /^\d+$/.test(s)) {
    return "Esta senha é muito comum. Escolha outra.";
  }
  const parteLocal = semAcento(contexto.email.split("@")[0] ?? "");
  if (parteLocal.length >= 4 && s.includes(parteLocal)) {
    return "A senha não pode conter o seu e-mail";
  }
  return null;
}
