/** Fonte de tempo injetável: o código de negócio nunca chama `new Date()` direto. */
export interface Relogio {
  agora(): Date;
}

export class RelogioSistema implements Relogio {
  agora(): Date {
    return new Date();
  }
}

/** Relógio controlável, para testes. */
export class RelogioFixo implements Relogio {
  constructor(private atual: Date) {}

  agora(): Date {
    return new Date(this.atual);
  }

  definir(data: Date): void {
    this.atual = new Date(data);
  }

  avancar(ms: number): void {
    this.atual = new Date(this.atual.getTime() + ms);
  }
}
