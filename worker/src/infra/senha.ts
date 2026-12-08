/** Hash de senha com PBKDF2-SHA256 (WebCrypto). Formato: pbkdf2$<iterações>$<salt base64>$<hash base64>. */
const ITERACOES = 100_000; // máximo aceito pelo runtime do Workers
const BYTES_SALT = 16;
const BITS_HASH = 256;

const paraBase64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes));
const deBase64 = (texto: string): Uint8Array =>
  Uint8Array.from(atob(texto), (c) => c.charCodeAt(0));

async function derivar(senha: string, salt: Uint8Array, iteracoes: number): Promise<Uint8Array> {
  const chave = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(senha),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: iteracoes },
    chave,
    BITS_HASH,
  );
  return new Uint8Array(bits);
}

/** Comparação que leva o mesmo tempo qualquer que seja o ponto da diferença. */
export function iguaisEmTempoConstante(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) diferenca |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diferenca === 0;
}

export async function hashSenha(senha: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(BYTES_SALT));
  const hash = await derivar(senha, salt, ITERACOES);
  return `pbkdf2$${ITERACOES}$${paraBase64(salt)}$${paraBase64(hash)}`;
}

export async function conferirSenha(senha: string, armazenado: string): Promise<boolean> {
  const partes = armazenado.split("$");
  if (partes.length !== 4 || partes[0] !== "pbkdf2") return false;
  const iteracoes = Number(partes[1]);
  if (!Number.isInteger(iteracoes) || iteracoes < 1 || iteracoes > ITERACOES) return false;
  try {
    const esperado = deBase64(partes[3] ?? "");
    const obtido = await derivar(senha, deBase64(partes[2] ?? ""), iteracoes);
    return iguaisEmTempoConstante(obtido, esperado);
  } catch {
    return false;
  }
}
