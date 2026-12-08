import type { Container } from "../container";
import type { Env } from "../env";
import type { UsuarioSessao } from "../repos/auth";

export type AppEnv = {
  Bindings: Env;
  Variables: { container: Container; usuario: UsuarioSessao };
};
