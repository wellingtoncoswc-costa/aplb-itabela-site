const PREFIXO = "painel:rascunho:";

/**
 * Cópia do que a pessoa está digitando, guardada neste computador. Se a sessão expirar ou a aba fechar,
 * o texto volta quando ela reabrir o item. Falhas do navegador (modo privado, cheio) são ignoradas.
 */
export const rascunhoLocal = {
  salvar(chave: string, valor: unknown): void {
    try {
      localStorage.setItem(PREFIXO + chave, JSON.stringify(valor));
    } catch {
      /* sem armazenamento: segue sem rascunho */
    }
  },
  ler(chave: string): Record<string, unknown> | null {
    try {
      const texto = localStorage.getItem(PREFIXO + chave);
      return texto ? (JSON.parse(texto) as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  },
  limpar(chave: string): void {
    try {
      localStorage.removeItem(PREFIXO + chave);
    } catch {
      /* nada a fazer */
    }
  },
};
