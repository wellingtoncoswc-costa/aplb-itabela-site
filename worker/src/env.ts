/** Recursos e segredos que a Cloudflare entrega ao Worker. */
export type Env = {
  DB: D1Database;
  MIDIA: R2Bucket;
  ASSETS: Fetcher;
  TURNSTILE_SECRET?: string;
  TURNSTILE_SITE_KEY?: string;
  RESEND_API_KEY?: string;
  AMBIENTE: "dev" | "producao";
};
