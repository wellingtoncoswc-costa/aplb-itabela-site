/** Onde ficam os arquivos enviados (fotos e PDFs). A versão real usa o R2; os testes usam memória. */
export interface MediaStorage {
  salvar(chave: string, dados: ArrayBuffer, tipo: string): Promise<void>;
  obter(chave: string): Promise<{ corpo: ReadableStream; tipo: string } | null>;
  remover(chave: string): Promise<void>;
}
