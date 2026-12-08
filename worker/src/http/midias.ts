import { Hono } from "hono";
import { z } from "zod";
import { ArquivoGrande, Invalido, NaoEncontrado } from "../erros";
import { exigirSessao } from "./middlewares";
import type { AppEnv } from "./tipos";

export const rotasMidias = new Hono<AppEnv>();

rotasMidias.use("/api/midias", exigirSessao);
rotasMidias.use("/api/midias/*", exigirSessao);

/** Folga acima do maior limite (PDF de 20 MB) para o corpo do formulário; passou disso, nem lemos. */
const MAXIMO_DO_PEDIDO = 25 * 1024 * 1024;

rotasMidias.get("/api/midias", async (c) => {
  const filtro = z.enum(["imagem", "pdf"]).optional().safeParse(c.req.query("tipo"));
  if (!filtro.success) throw new Invalido({ tipo: "Use imagem ou pdf." });
  return c.json(await c.get("container").services.midias.listar(filtro.data));
});

rotasMidias.post("/api/midias", async (c) => {
  const tamanho = Number(c.req.header("Content-Length") ?? 0);
  if (tamanho > MAXIMO_DO_PEDIDO) throw new ArquivoGrande("O arquivo é grande demais para enviar.");
  const form = await c.req.formData().catch(() => null);
  const arquivo = form?.get("arquivo");
  if (!(arquivo instanceof File)) {
    throw new Invalido(
      { arquivo: "Escolha um arquivo para enviar." },
      "Escolha um arquivo para enviar.",
    );
  }
  const { midia, novo } = await c.get("container").services.midias.enviar({
    nome: arquivo.name,
    tipoDeclarado: arquivo.type,
    dados: await arquivo.arrayBuffer(),
  });
  return c.json(midia, novo ? 201 : 200);
});

rotasMidias.delete("/api/midias/:id", async (c) => {
  const id = Number(c.req.param("id"));
  if (!Number.isInteger(id) || id <= 0) throw new NaoEncontrado();
  await c.get("container").services.midias.remover(id);
  return c.json({ ok: true });
});
