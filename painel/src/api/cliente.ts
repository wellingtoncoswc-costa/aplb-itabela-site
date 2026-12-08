/** Erro devolvido pela API, já com mensagem em português para mostrar à pessoa. */
export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly mensagem: string,
    readonly campos?: Record<string, string>,
    /** Identificador estável enviado pelo servidor (ex.: "versao_desatualizada"). */
    readonly codigo?: string,
  ) {
    super(mensagem);
    this.name = "ErroApi";
  }
}

export const EVENTO_SESSAO_EXPIRADA = "sessao-expirada";

export const MSG_SEM_CONEXAO =
  "Não foi possível falar com o servidor. Confira a internet e tente de novo.";
export const MSG_GENERICA = "Algo deu errado. Tente de novo em instantes.";

/** Nestas rotas 401 significa "senha errada" ou "ninguém entrou ainda", não "a sessão terminou". */
const SEM_AVISO_DE_SESSAO = ["/api/auth/entrar", "/api/auth/eu"];

/**
 * Único ponto de contato do painel com o servidor. Envia o cabeçalho de segurança, lê o JSON
 * e converte qualquer falha em `ErroApi`. Um 401 fora do login avisa o app (`sessao-expirada`).
 */
export async function api<T = unknown>(
  metodo: string,
  caminho: string,
  corpo?: unknown,
): Promise<T> {
  const cabecalhos = new Headers({ "X-Requested-With": "painel" });
  let body: BodyInit | undefined;
  if (corpo instanceof FormData) {
    body = corpo; // o navegador define o Content-Type com a divisória do multipart
  } else if (corpo !== undefined) {
    cabecalhos.set("Content-Type", "application/json");
    body = JSON.stringify(corpo);
  }

  let resposta: Response;
  try {
    resposta = await fetch(caminho, { method: metodo, headers: cabecalhos, body });
  } catch {
    throw new ErroApi(0, MSG_SEM_CONEXAO);
  }

  const texto = await resposta.text();
  let dados: unknown = null;
  try {
    dados = texto ? JSON.parse(texto) : null;
  } catch {
    /* resposta que não é JSON: tratada abaixo */
  }

  if (!resposta.ok) {
    if (resposta.status === 401 && !SEM_AVISO_DE_SESSAO.includes(caminho)) {
      window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
    }
    const d = dados as { erro?: string; campos?: Record<string, string>; codigo?: string } | null;
    throw new ErroApi(resposta.status, d?.erro ?? MSG_GENERICA, d?.campos, d?.codigo);
  }
  return dados as T;
}
