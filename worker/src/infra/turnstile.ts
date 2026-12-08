/** Confirmação anti-robô (Cloudflare Turnstile). */
export interface VerificadorTurnstile {
  verificar(token: string, ip: string): Promise<boolean>;
}

/** Usado só em desenvolvimento e nos testes, quando não há chave configurada. */
export class TurnstileSempreValido implements VerificadorTurnstile {
  async verificar(): Promise<boolean> {
    return true;
  }
}

/** Usado em produção quando o segredo não foi configurado: recusa tudo em vez de deixar o formulário aberto. */
export class TurnstileNaoConfigurado implements VerificadorTurnstile {
  async verificar(): Promise<boolean> {
    console.error(
      "TURNSTILE_SECRET não está configurado; os formulários públicos estão recusando envios.",
    );
    return false;
  }
}

export class TurnstileCloudflare implements VerificadorTurnstile {
  constructor(
    private readonly segredo: string,
    private readonly requisitar: typeof fetch = fetch,
  ) {}

  async verificar(token: string, ip: string): Promise<boolean> {
    if (!token) return false;
    const form = new FormData();
    form.set("secret", this.segredo);
    form.set("response", token);
    form.set("remoteip", ip);
    try {
      const resposta = await this.requisitar(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          body: form,
        },
      );
      if (!resposta.ok) return false;
      const corpo = (await resposta.json()) as { success?: boolean };
      return corpo.success === true;
    } catch {
      return false;
    }
  }
}
