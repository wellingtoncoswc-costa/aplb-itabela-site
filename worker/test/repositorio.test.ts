import { env } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { Conflito, Invalido, NaoEncontrado } from "../src/erros";
import { D1Repositorio } from "../src/infra/d1-repository";
import { RelogioFixo } from "../src/infra/clock";
import { MemoriaRepositorio } from "../src/infra/memory-repository";
import type { Repositorio } from "../src/infra/repositorio";
import { RECURSOS } from "../src/repos/recursos";
import { limparBanco as limpar } from "./ajuda";
import { semear } from "../src/seed/semente";

const noticia = (n: number, extra: Record<string, unknown> = {}) => ({
  slug: `noticia-${n}`,
  titulo: `Notícia ${n}`,
  resumo: "",
  corpo: "<p>x</p>",
  capa_midia_id: null,
  categoria: "Geral",
  destaque: false,
  status: "publicado",
  publicar_em: null,
  autor_id: null,
  ...extra,
});

const relogio = new RelogioFixo(new Date("2026-12-08T12:00:00.000Z"));

const fabricas: Array<[string, () => Repositorio]> = [
  ["D1Repositorio", () => new D1Repositorio(env.DB, RECURSOS.noticias, relogio)],
  ["MemoriaRepositorio", () => new MemoriaRepositorio(RECURSOS.noticias, relogio)],
];

describe.each(fabricas)("contrato do repositório: %s", (_nome, criar) => {
  let repo: Repositorio;
  beforeEach(async () => {
    await limpar();
    relogio.definir(new Date("2026-12-08T12:00:00.000Z"));
    repo = criar();
  });

  it("cria e obtém, convertendo booleanos", async () => {
    const criada = await repo.criar(noticia(1, { destaque: true }));
    expect(criada.id).toBeGreaterThan(0);
    expect(criada["destaque"]).toBe(true);
    expect(criada["excluido_em"]).toBeNull();
    expect(await repo.obter(criada.id)).toEqual(criada);
  });

  it("lista da mais recente para a mais antiga e sem as excluídas", async () => {
    const a = await repo.criar(noticia(1));
    relogio.avancar(1000);
    const b = await repo.criar(noticia(2));
    await repo.excluir(a.id);
    expect((await repo.listar()).map((n) => n.id)).toEqual([b.id]);
    expect((await repo.listar({ incluirExcluidos: true })).map((n) => n.id)).toEqual([b.id, a.id]);
  });

  it("restaura uma notícia excluída", async () => {
    const a = await repo.criar(noticia(1));
    await repo.excluir(a.id);
    await repo.restaurar(a.id);
    expect((await repo.listar()).map((n) => n.id)).toEqual([a.id]);
  });

  it("atualiza com a versão esperada e muda atualizado_em", async () => {
    const a = await repo.criar(noticia(1));
    const nova = await repo.atualizar(a.id, { titulo: "Outro título" }, a.atualizado_em);
    expect(nova["titulo"]).toBe("Outro título");
    expect(nova.atualizado_em > a.atualizado_em).toBe(true);
  });

  it("recusa atualização com versão desatualizada", async () => {
    const a = await repo.criar(noticia(1));
    await repo.atualizar(a.id, { titulo: "Primeira edição" }, a.atualizado_em);
    await expect(
      repo.atualizar(a.id, { titulo: "Segunda edição" }, a.atualizado_em),
    ).rejects.toThrow(
      new Conflito(
        "Outra pessoa alterou este item. Recarregue para ver a versão atual.",
        "versao_desatualizada",
      ),
    );
  });

  it("responde NaoEncontrado para id inexistente", async () => {
    await expect(repo.obter(999)).rejects.toBeInstanceOf(NaoEncontrado);
    await expect(repo.excluir(999)).rejects.toBeInstanceOf(NaoEncontrado);
    await expect(
      repo.atualizar(999, { titulo: "x" }, "2026-01-01T00:00:00.000Z"),
    ).rejects.toBeInstanceOf(NaoEncontrado);
  });

  it("avisa quando o endereço (slug) já existe", async () => {
    await repo.criar(noticia(1));
    await expect(repo.criar(noticia(1, { titulo: "Repetida" }))).rejects.toThrow(
      new Conflito("Já existe um item com este nome ou endereço. Mude o título ou o endereço."),
    );
  });

  it("conta itens por campo, ignorando excluídos", async () => {
    const a = await repo.criar(noticia(1, { categoria: "Piso" }));
    await repo.criar(noticia(2, { categoria: "Piso" }));
    await repo.criar(noticia(3));
    await repo.excluir(a.id);
    expect(await repo.contarOnde("categoria", "Piso")).toBe(1);
    await expect(repo.contarOnde("coluna_inexistente", 1)).rejects.toBeInstanceOf(Invalido);
  });

  it("lista só as excluídas e apaga de vez as mais antigas que a data", async () => {
    const velha = await repo.criar(noticia(1));
    const recente = await repo.criar(noticia(2));
    await repo.criar(noticia(3));
    await repo.excluir(velha.id);
    relogio.avancar(40 * 24 * 3600 * 1000);
    await repo.excluir(recente.id);
    expect((await repo.listarExcluidos()).map((n) => n.id).sort()).toEqual(
      [velha.id, recente.id].sort(),
    );
    const corte = new Date(relogio.agora().getTime() - 30 * 24 * 3600 * 1000).toISOString();
    expect(await repo.apagarDeVez(corte)).toBe(1);
    expect((await repo.listarExcluidos()).map((n) => n.id)).toEqual([recente.id]);
    await expect(repo.obter(velha.id)).rejects.toBeInstanceOf(NaoEncontrado);
  });

  it("não aceita reordenar um recurso sem ordem", async () => {
    await expect(repo.reordenar([1, 2])).rejects.toBeInstanceOf(Invalido);
  });
});

describe.each([
  ["D1Repositorio", (def: (typeof RECURSOS)["faq"]) => new D1Repositorio(env.DB, def, relogio)],
  ["MemoriaRepositorio", (def: (typeof RECURSOS)["faq"]) => new MemoriaRepositorio(def, relogio)],
])("recurso com ordem: %s", (_nome, criar) => {
  beforeEach(limpar);

  it("numera no fim e reordena", async () => {
    const repo = criar(RECURSOS.faq);
    const a = await repo.criar({ pergunta: "A?", resposta: "a" });
    const b = await repo.criar({ pergunta: "B?", resposta: "b" });
    const c = await repo.criar({ pergunta: "C?", resposta: "c" });
    expect((await repo.listar()).map((x) => x.id)).toEqual([a.id, b.id, c.id]);
    await repo.reordenar([c.id, a.id, b.id]);
    expect((await repo.listar()).map((x) => x.id)).toEqual([c.id, a.id, b.id]);
  });
});

describe("semente", () => {
  beforeEach(limpar);

  it("deixa 6 notícias e 13 categorias de documentos", async () => {
    await semear(env.DB);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM noticias").first<{ n: number }>();
    const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM doc_categorias").first<{
      n: number;
    }>();
    expect(n?.n).toBe(6);
    expect(c?.n).toBe(13);
  });

  it("não duplica quando já há dados", async () => {
    await semear(env.DB);
    await semear(env.DB);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM noticias").first<{ n: number }>();
    expect(n?.n).toBe(6);
  });

  it("gera registros que passam nos esquemas compartilhados", async () => {
    await semear(env.DB);
    for (const nome of Object.keys(RECURSOS) as Array<keyof typeof RECURSOS>) {
      if (nome === "mensagens" || nome === "usuarios") continue;
      const itens = await new D1Repositorio(env.DB, RECURSOS[nome], relogio).listar();
      for (const item of itens) {
        const r = RECURSOS[nome].schema.safeParse(item);
        expect(r.success, `${nome} #${item.id}`).toBe(true);
      }
    }
  });
});
