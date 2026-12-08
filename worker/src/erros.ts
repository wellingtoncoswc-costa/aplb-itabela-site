/** Erros previstos da aplicação. Cada um já traz o status HTTP e uma mensagem que a pessoa entende. */
export class ErroApp extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
    readonly campos?: Record<string, string>,
    /** Identificador estável para o painel decidir o que mostrar (ex.: botão "Recarregar"). */
    readonly codigo?: string,
  ) {
    super(mensagem);
    this.name = new.target.name;
  }
}

export class NaoEncontrado extends ErroApp {
  constructor(mensagem = "Não encontramos este item. Ele pode ter sido removido.") {
    super(404, mensagem);
  }
}

export class Conflito extends ErroApp {
  constructor(mensagem: string, codigo?: string) {
    super(409, mensagem, undefined, codigo);
  }
}

export class Invalido extends ErroApp {
  constructor(campos: Record<string, string>, mensagem = "Confira os campos destacados.") {
    super(400, mensagem, campos);
  }
}

export class NaoAutorizado extends ErroApp {
  constructor(mensagem = "Entre com seu e-mail e senha para continuar.") {
    super(401, mensagem);
  }
}

export class Proibido extends ErroApp {
  constructor(mensagem = "Você não tem permissão para fazer isso.") {
    super(403, mensagem);
  }
}

export class ArquivoGrande extends ErroApp {
  constructor(mensagem: string) {
    super(413, mensagem);
  }
}

export class LimiteExcedido extends ErroApp {
  constructor(mensagem = "Muitas tentativas seguidas. Aguarde alguns minutos.") {
    super(429, mensagem);
  }
}

export const MSG_PERFIL = "Seu perfil não permite esta ação";
