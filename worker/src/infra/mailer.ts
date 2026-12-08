export type EmailParaEnviar = { para: string; assunto: string; texto: string };

/** Envio de e-mail (padrão Adapter): o serviço real é o Resend; sem chave, nada é enviado. */
export interface Mailer {
  enviar(email: EmailParaEnviar): Promise<void>;
}

export class NullMailer implements Mailer {
  async enviar(): Promise<void> {}
}

export class ResendMailer implements Mailer {
  constructor(
    private readonly chave: string,
    private readonly remetente: string,
    private readonly requisitar: typeof fetch = fetch,
  ) {}

  async enviar({ para, assunto, texto }: EmailParaEnviar): Promise<void> {
    const resposta = await this.requisitar("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: this.remetente, to: [para], subject: assunto, text: texto }),
    });
    if (!resposta.ok) throw new Error(`Resend recusou o envio (${resposta.status})`);
  }
}
