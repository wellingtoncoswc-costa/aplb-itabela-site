import { Hono } from "hono";
import type { Context } from "hono";
import { z } from "zod";
import { Invalido, NaoEncontrado } from "../erros";
import { ehRecurso } from "../repos/recursos";
import type { ConteudoService } from "../services/conteudo-service";
import { getCookie } from "hono/cookie";
import { COOKIE_SESSAO, exigirPerfil, exigirSessao } from "./middlewares";
import type { AppEnv } from "./tipos";

export const rotasRecursos = new Hono<AppEnv>();

rotasRecursos.use("/api/r/*", exigirSessao);
rotasRecursos.use("/api/historico/*", exigirSessao);
rotasRecursos.use("/api/lixeira", exigirSessao);

type Ctx = Context<AppEnv>;

function servico(c: Ctx, nome = c.req.param("recurso")): ConteudoService {
  if (!nome || !ehRecurso(nome)) throw new NaoEncontrado("Este tipo de conteúdo não existe.");
  return c.get("container").services.conteudo[nome];
}

function idDe(c: Ctx, param = "id"): number {
  const id = Number(c.req.param(param));
  if (!Number.isInteger(id) || id <= 0) throw new NaoEncontrado();
  return id;
}

const lerCorpo = (c: Ctx): Promise<unknown> => c.req.json().catch(() => null);

const ordemSchema = z.object({ ids: z.array(z.number().int().positive()).min(1).max(1000) });

rotasRecursos.get("/api/r/:recurso", async (c) =>
  c.json(await servico(c).listar(c.get("usuario"))),
);

rotasRecursos.post("/api/r/:recurso", async (c) =>
  c.json(await servico(c).criar(await lerCorpo(c), c.get("usuario")), 201),
);

// Esta rota precisa vir antes de "/:id", senão "ordem" seria lido como um número.
rotasRecursos.put("/api/r/:recurso/ordem", async (c) => {
  const lido = ordemSchema.safeParse(await lerCorpo(c));
  if (!lido.success) throw new Invalido({ ids: "A lista de itens está inválida." });
  await servico(c).reordenar(lido.data.ids, c.get("usuario"));
  return c.json({ ok: true });
});

rotasRecursos.get("/api/r/:recurso/:id", async (c) =>
  c.json(await servico(c).obter(idDe(c), c.get("usuario"))),
);

rotasRecursos.put("/api/r/:recurso/:id", async (c) => {
  const corpo = await lerCorpo(c);
  const id = idDe(c);
  const registro = await servico(c).atualizar(id, corpo, c.get("usuario"));
  // Senha nova: as sessões abertas (de outro computador, de quem soubesse a senha antiga) deixam de valer.
  const trocouSenha =
    c.req.param("recurso") === "usuarios" &&
    typeof corpo === "object" &&
    corpo !== null &&
    typeof (corpo as Record<string, unknown>)["senha"] === "string" &&
    (corpo as Record<string, unknown>)["senha"] !== "";
  if (trocouSenha) {
    const atual = id === c.get("usuario").id ? (getCookie(c, COOKIE_SESSAO) ?? "") : undefined;
    await c.get("container").services.auth.encerrarSessoes(id, atual);
  }
  return c.json(registro);
});

rotasRecursos.post("/api/r/usuarios/:id/encerrar-sessoes", exigirPerfil("admin"), async (c) => {
  await c.get("container").services.auth.encerrarSessoes(idDe(c));
  return c.json({ ok: true });
});

rotasRecursos.delete("/api/r/:recurso/:id", async (c) => {
  await servico(c).excluir(idDe(c), c.get("usuario"));
  return c.json({ ok: true });
});

rotasRecursos.post("/api/r/:recurso/:id/restaurar", async (c) =>
  c.json(await servico(c).restaurar(idDe(c), c.get("usuario"))),
);

rotasRecursos.get("/api/r/:recurso/:id/versoes", async (c) =>
  c.json(await servico(c).versoes(idDe(c), c.get("usuario"))),
);

rotasRecursos.post("/api/historico/:id/desfazer", async (c) => {
  const versao = await c.get("container").historico.obter(idDe(c));
  return c.json(await servico(c, versao.tabela).desfazer(versao, c.get("usuario")));
});

rotasRecursos.get("/api/lixeira", async (c) =>
  c.json({ itens: await c.get("container").services.lixeira.listar(c.get("usuario")) }),
);
