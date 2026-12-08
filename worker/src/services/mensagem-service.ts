import { mensagemPublicaEntradaSchema } from "@aplb/shared/schemas";
import { ErroApp, Invalido, LimiteExcedido } from "../erros";
import type { Relogio } from "../infra/clock";
import type { Mailer } from "../infra/mailer";
import type { Repositorio } from "../infra/repositorio";
import type { VerificadorTurnstile } from "../infra/turnstile";
import { lerConfigSite } from "../repos/config";
import type { Tentativas } from "../repos/tentativas";

const LIMITE_ENVIOS = 5;
const JANELA_MS = 10 * 60 * 1000;

export class MensagemService {
  constructor(
    private readonly mensagens: Repositorio,
    private readonly db: D1Database,
    private readonly tentativas: Tentativas,
    private readonly turnstile: VerificadorTurnstile,
    private readonly mailer: Mailer,
    private readonly relogio: Relogio,
    private readonly aposResposta: (tarefa: Promise<unknown>) => void,
  ) {}

  async receber(corpo: unknown, ip: string): Promise<void> {
    if ((await this.tentativas.contar("envio", ip, JANELA_MS)) >= LIMITE_ENVIOS) {
      throw new LimiteExcedido("Muitos envios seguidos. Aguarde alguns minutos.");
    }
    await this.tentativas.registrar("envio", ip);

    const lido = mensagemPublicaEntradaSchema.safeParse(corpo);
    if (!lido.success) {
      const campos: Record<string, string> = {};
      for (const problema of lido.error.issues)
        campos[String(problema.path[0] ?? "formulario")] ??= problema.message;
      throw new Invalido(campos, lido.error.issues[0]?.message ?? "Confira os dados enviados.");
    }
    const { turnstile, consentimento: _aceito, ...campos } = lido.data;

    if (!(await this.turnstile.verificar(turnstile, ip))) {
      throw new ErroApp(400, "Não conseguimos confirmar que você não é um robô. Tente de novo.");
    }

    const { tipo, ...resto } = campos;
    const dados: Record<string, string> = { consentimento_em: this.relogio.agora().toISOString() };
    for (const [k, v] of Object.entries(resto)) if (v !== "") dados[k] = v;
    await this.mensagens.criar({ tipo, dados, lida: false });

    this.aposResposta(
      this.avisar(tipo, resto.nome).catch((e) => console.error("Aviso por e-mail falhou", e)),
    );
  }

  /** O e-mail só avisa que chegou algo; os dados da pessoa ficam no painel. */
  private async avisar(tipo: string, nome: string): Promise<void> {
    const config = await lerConfigSite(this.db);
    const para = config.email_aviso || config.email;
    if (!para) return;
    const rotulo = tipo === "filiacao" ? "pedido de filiação" : "mensagem de contato";
    await this.mailer.enviar({
      para,
      assunto: `Novo ${rotulo} de ${nome} pelo site`,
      texto: `Chegou um ${rotulo} pelo site do núcleo.\n\nPara ler e responder, entre no painel: https://aplbitabela.com.br/painel/mensagens`,
    });
  }
}
