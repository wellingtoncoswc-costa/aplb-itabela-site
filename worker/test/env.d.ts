import type { D1Migration } from "@cloudflare/vitest-pool-workers";
import type { Env as EnvApp } from "../src/env";
import type * as ModuloPrincipal from "../src/index";

declare global {
  namespace Cloudflare {
    interface GlobalProps {
      mainModule: typeof ModuloPrincipal;
    }
    interface Env extends EnvApp {
      MIGRATIONS: D1Migration[];
    }
  }
}
