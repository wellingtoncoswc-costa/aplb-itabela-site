import type { Container } from "../container";
import type { Env } from "../env";

export type AppEnv = { Bindings: Env; Variables: { container: Container } };
