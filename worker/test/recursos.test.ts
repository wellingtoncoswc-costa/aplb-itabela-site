import { env } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { criarApp } from "../src/app";
import { createContainer } from "../src/container";
import type { Env } from "../src/env";
import { RelogioFixo } from "../src/infra/clock";
import { hashSenha } from "../src/infra/senha";
import { NOMES_RECURSOS } from "../src/repos/recursos";
import { semear } from "../src/seed/semente";
import { limparBanco } from "./ajuda";

const ctx = {
  waitUntil: () => {},
  passThroughOnException: () => {},
} as unknown as ExecutionContext;
const relogio = new RelogioFixo(new Date("2026-12-08T12:00:00.000Z"));
const app = criarApp((e: Env, c: ExecutionContext) => createContainer(e, c, { clock: relogio }));

let versaoCache = 1000;
let HASH = "";
let admin = "";
let editor = "";

beforeAll(async () => {
  HASH = await hashSenha("uma-senha-bem-longa-2026");
});

async function sessaoDe(email: string, perfil: "admin" | "editor"): Promise<string> {
  const agora = relogio.agora().toISOString();
  const r = await env.DB.prepare(
    "INSERT INTO usuarios (nome, email, senha_hash, perfil, ativo, criado_em, atualizado_em) VALUES (?, ?, ?, ?, 1, ?, ?)",
  )
    .bind(`Pessoa ${perfil}`, email, HASH, perfil, agora, agora)
    .run();
  const token = `token-${perfil}-${Math.random().toString(36).slice(2)}-xxxxxxxxxxxxxxxxxxxxxxxx`;
  const hash = [
    ...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))),
  ]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  await env.DB.prepare(
    "INSERT INTO sessoes (id, usuario_id, expira_em, criado_em) VALUES (?, ?, ?, ?)",
  )
    .bind(hash, Number(r.meta.last_row_id), "2027-12-31T00:00:00.000Z", agora)
    .run();
  return token;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Resposta = any;

async function api(metodo: string, caminho: string, token: string | null, corpo?: unknown) {
  const headers: Record<string, string> = {
    "X-Requested-With": "painel",
    "Content-Type": "application/json",
  };
  if (token) headers["Cookie"] = `sessao=${token}`;
  const r = await app.request(
    caminho,
    { method: metodo, headers, ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }) },
    env,
    ctx,
  );
  const texto = await r.text();
  let json: Resposta = null;
  try {
    json = JSON.parse(texto);
  } catch {
    /* resposta não é JSON (páginas do site) */
  }
  return { status: r.status, json, texto };
}

beforeEach(async () => {
  await limparBanco();
  await semear(env.DB);
  relogio.definir(new Date("2026-12-08T12:00:00.000Z"));
  admin = await sessaoDe("admin@exemplo.com", "admin");
  editor = await sessaoDe("editor@exemplo.com", "editor");
  // O cache da borda sobrevive à limpeza do banco: cada teste usa uma versão que nunca se repete.
  await env.DB.prepare(
    "INSERT INTO config (chave, valor, atualizado_em) VALUES ('cache_versao', ?, ?)",
  )
    .bind(String(++versaoCache), relogio.agora().toISOString())
    .run();
});

const idDe = async (tabela: string, onde = "1=1") =>
  (
    await env.DB.prepare(`SELECT id FROM "${tabela}" WHERE ${onde} ORDER BY id LIMIT 1`).first<{
      id: number;
    }>()
  )?.id ?? 0;

/** Um caso por recurso: corpo para criar e uma alteração para editar. */
const CASOS: Record<
  string,
  { novo: () => Promise<Record<string, unknown>>; mudar: Record<string, unknown> }
> = {
  noticias: {
    novo: async () => ({ titulo: "Nova notícia", categoria: "Geral", status: "rascunho" }),
    mudar: { titulo: "Notícia editada" },
  },
  eventos: {
    novo: async () => ({ titulo: "Novo evento", data: "2027-03-01", hora: "9h", local: "Sede" }),
    mudar: { titulo: "Evento editado" },
  },
  doc_categorias: {
    novo: async () => ({ grupo: "Publicações", nome: "Nova categoria" }),
    mudar: { nome: "Categoria editada" },
  },
  documentos: {
    novo: async () => ({
      categoria_id: await idDe("doc_categorias"),
      numero: "Doc 1/2027",
      data: "2027-01-10",
    }),
    mudar: { numero: "Doc editado" },
  },
  albuns: {
    novo: async () => ({ titulo: "Novo álbum", data: "2027-01-10" }),
    mudar: { titulo: "Álbum editado" },
  },
  fotos: {
    novo: async () => {
      const a = await api("POST", "/api/r/albuns", admin, {
        titulo: "Álbum das fotos",
        data: "2027-01-10",
      });
      return { album_id: a.json.id, midia_id: 1, legenda: "Legenda" };
    },
    mudar: { legenda: "Legenda editada" },
  },
  diretoria: {
    novo: async () => ({ nome: "Pessoa Nova", cargo: "Cargo" }),
    mudar: { nome: "Pessoa Editada" },
  },
  escolas: {
    novo: async () => ({ escola: "Escola Nova", representante: "Alguém" }),
    mudar: { escola: "Escola Editada" },
  },
  paginas: { novo: async () => ({ titulo: "Página nova" }), mudar: { titulo: "Página editada" } },
  faq: {
    novo: async () => ({ pergunta: "Pergunta nova?", resposta: "Sim." }),
    mudar: { pergunta: "Pergunta editada?" },
  },
  banners: { novo: async () => ({ titulo: "Banner novo" }), mudar: { titulo: "Banner editado" } },
  atalhos: {
    novo: async () => ({ rotulo: "Atalho novo", link: "/contato" }),
    mudar: { rotulo: "Atalho editado" },
  },
  menu: {
    novo: async () => ({ rotulo: "Item novo", link: "/x" }),
    mudar: { rotulo: "Item editado" },
  },
  usuarios: {
    novo: async () => ({
      nome: "Nova Pessoa",
      email: "nova@exemplo.com",
      perfil: "editor",
      senha: "senha-bem-longa-9",
    }),
    mudar: { nome: "Pessoa Editada" },
  },
};

describe("sessão e perfis", () => {
  it("pede login sem sessão", async () => {
    expect((await api("GET", "/api/r/noticias", null)).status).toBe(401);
    expect((await api("GET", "/api/config", null)).status).toBe(401);
    expect((await api("GET", "/api/previa/dados", null)).status).toBe(401);
  });

  it("barra o editor em usuários, menu e configurações", async () => {
    for (const caminho of ["/api/r/usuarios", "/api/r/menu", "/api/config"]) {
      const r = await api("GET", caminho, editor);
      expect(r.status, caminho).toBe(403);
      expect(r.json.erro).toBe("Seu perfil não permite esta ação");
    }
    expect((await api("PUT", "/api/config", editor, {})).status).toBe(403);
    expect((await api("POST", "/api/r/menu", editor, { rotulo: "x" })).status).toBe(403);
  });

  it("deixa o editor nos demais recursos", async () => {
    expect((await api("GET", "/api/r/noticias", editor)).status).toBe(200);
    expect((await api("GET", "/api/r/mensagens", editor)).status).toBe(200);
  });

  it("responde 404 para recurso desconhecido", async () => {
    expect((await api("GET", "/api/r/senhas", admin)).status).toBe(404);
  });
});

describe.each(Object.entries(CASOS))("recurso %s", (recurso, caso) => {
  it("cria, lista, edita, exclui e restaura", async () => {
    const corpo = await caso.novo();
    const criado = await api("POST", `/api/r/${recurso}`, admin, corpo);
    expect(criado.status, criado.texto).toBe(201);
    const id = criado.json.id as number;
    expect(criado.json.senha_hash).toBeUndefined();

    const lista = await api("GET", `/api/r/${recurso}`, admin);
    expect((lista.json as Array<{ id: number }>).some((x) => x.id === id)).toBe(true);

    relogio.avancar(1000);
    const editado = await api("PUT", `/api/r/${recurso}/${id}`, admin, {
      ...corpo,
      ...caso.mudar,
      senha: undefined,
      atualizado_em: criado.json.atualizado_em,
    });
    expect(editado.status, editado.texto).toBe(200);
    expect(Object.entries(caso.mudar).every(([k, v]) => editado.json[k] === v)).toBe(true);

    const apagado = await api("DELETE", `/api/r/${recurso}/${id}`, admin);
    expect(apagado.status, apagado.texto).toBe(200);
    const depois = await api("GET", `/api/r/${recurso}`, admin);
    expect((depois.json as Array<{ id: number }>).some((x) => x.id === id)).toBe(false);

    const volta = await api("POST", `/api/r/${recurso}/${id}/restaurar`, admin);
    expect(volta.status, volta.texto).toBe(200);
    const final = await api("GET", `/api/r/${recurso}`, admin);
    expect((final.json as Array<{ id: number }>).some((x) => x.id === id)).toBe(true);
  });
});

describe("recurso mensagens", () => {
  it("lista, marca como lida, exclui e restaura, mas não cria pelo painel", async () => {
    const agora = relogio.agora().toISOString();
    const r = await env.DB.prepare(
      "INSERT INTO mensagens (tipo, dados, lida, criado_em, atualizado_em) VALUES ('contato', '{\"nome\":\"Ana\"}', 0, ?, ?)",
    )
      .bind(agora, agora)
      .run();
    const id = Number(r.meta.last_row_id);
    const lista = await api("GET", "/api/r/mensagens", editor);
    expect(lista.json[0].dados).toEqual({ nome: "Ana" });
    expect(lista.json[0].lida).toBe(false);

    relogio.avancar(1000);
    const lida = await api("PUT", `/api/r/mensagens/${id}`, editor, {
      tipo: "contato",
      dados: { nome: "Ana" },
      lida: true,
      atualizado_em: lista.json[0].atualizado_em,
    });
    expect(lida.json.lida).toBe(true);
    expect((await api("DELETE", `/api/r/mensagens/${id}`, editor)).status).toBe(200);
    expect((await api("POST", `/api/r/mensagens/${id}/restaurar`, editor)).status).toBe(200);
    expect(
      (await api("POST", "/api/r/mensagens", editor, { tipo: "contato", dados: {}, lida: false }))
        .status,
    ).toBe(400);
  });
});

describe("validação e edição simultânea", () => {
  it("devolve a mensagem em português e o campo com problema", async () => {
    const r = await api("POST", "/api/r/noticias", admin, { titulo: "", categoria: "Geral" });
    expect(r.status).toBe(400);
    expect(r.json.erro).toBe("Coloque um título para a notícia");
    expect(r.json.campos.titulo).toBe("Coloque um título para a notícia");
  });

  it("recusa edição feita sobre uma versão antiga", async () => {
    const criado = await api("POST", "/api/r/noticias", admin, {
      titulo: "Original",
      categoria: "Geral",
      status: "rascunho",
    });
    relogio.avancar(1000);
    await api("PUT", `/api/r/noticias/${criado.json.id}`, admin, {
      titulo: "Edição da pessoa A",
      categoria: "Geral",
      status: "rascunho",
      atualizado_em: criado.json.atualizado_em,
    });
    const b = await api("PUT", `/api/r/noticias/${criado.json.id}`, editor, {
      titulo: "Edição da pessoa B",
      categoria: "Geral",
      status: "rascunho",
      atualizado_em: criado.json.atualizado_em,
    });
    expect(b.status).toBe(409);
    expect(b.json.erro).toBe("Outra pessoa alterou este item. Recarregue para ver a versão atual.");
    expect(b.json.codigo).toBe("versao_desatualizada");
  });

  it("exige a versão ao editar", async () => {
    const criado = await api("POST", "/api/r/noticias", admin, {
      titulo: "Original",
      categoria: "Geral",
      status: "rascunho",
    });
    const r = await api("PUT", `/api/r/noticias/${criado.json.id}`, admin, {
      titulo: "Sem versão",
      categoria: "Geral",
    });
    expect(r.status).toBe(400);
    expect(r.json.erro).toBe("Falta a versão do item. Recarregue a página e tente de novo.");
  });

  it("ignora campos de sistema enviados pelo cliente", async () => {
    const r = await api("POST", "/api/r/noticias", editor, {
      titulo: "Tentativa",
      categoria: "Geral",
      status: "rascunho",
      autor_id: 999,
      excluido_em: "2020-01-01T00:00:00.000Z",
      id: 5000,
    });
    expect(r.status).toBe(201);
    expect(r.json.id).not.toBe(5000);
    expect(r.json.excluido_em).toBeNull();
    expect(r.json.autor_id).not.toBe(999);
  });
});

describe("notícias", () => {
  it("gera o endereço a partir do título e evita repetição", async () => {
    const a = await api("POST", "/api/r/noticias", admin, {
      titulo: "Assembleia Geral: Reajuste 2027!",
      categoria: "G",
      status: "rascunho",
    });
    const b = await api("POST", "/api/r/noticias", admin, {
      titulo: "Assembleia Geral: Reajuste 2027!",
      categoria: "G",
      status: "rascunho",
    });
    expect(a.json.slug).toBe("assembleia-geral-reajuste-2027");
    expect(b.json.slug).toBe("assembleia-geral-reajuste-2027-2");
  });

  it("registra o autor e a data ao publicar", async () => {
    const r = await api("POST", "/api/r/noticias", editor, {
      titulo: "Publicada agora",
      categoria: "G",
      status: "publicado",
    });
    expect(r.json.autor_id).toBeGreaterThan(0);
    expect(r.json.publicar_em).toBe("2026-12-08T12:00:00.000Z");
  });

  it("limpa o HTML do corpo antes de gravar", async () => {
    const r = await api("POST", "/api/r/noticias", editor, {
      titulo: "Com script",
      categoria: "G",
      status: "rascunho",
      corpo: '<p onclick="x()">Olá</p><script>alert(1)</script><a href="javascript:x">ruim</a>',
    });
    expect(r.json.corpo).toBe("<p>Olá</p>ruim");
  });

  it("mostra o novo título na página inicial logo depois de salvar (cache purgado)", async () => {
    const antes = await app.request("/", {}, env, ctx);
    expect(await antes.text()).toContain("Assembleia geral discute proposta de reajuste para 2027");
    const id = await idDe("noticias", "slug = 'assembleia-dezembro'");
    const atual = await api("GET", `/api/r/noticias/${id}`, admin);
    relogio.avancar(1000);
    const r = await api("PUT", `/api/r/noticias/${id}`, admin, {
      ...atual.json,
      titulo: "Título trocado pelo painel",
      atualizado_em: atual.json.atualizado_em,
    });
    expect(r.status, r.texto).toBe(200);
    const depois = await app.request("/", {}, env, ctx);
    expect(await depois.text()).toContain("Título trocado pelo painel");
  });
});

describe("posição dos itens", () => {
  it("coloca o item novo no fim da lista", async () => {
    const criado = await api("POST", "/api/r/faq", admin, {
      pergunta: "Última?",
      resposta: "Sim.",
    });
    const lista = (await api("GET", "/api/r/faq", admin)).json as Array<{ id: number }>;
    expect(lista.at(-1)?.id).toBe(criado.json.id);
  });

  it("não zera a posição quando a edição não a envia", async () => {
    const antes = (
      (await api("GET", "/api/r/faq", admin)).json as Array<Record<string, Resposta>>
    )[1]!;
    relogio.avancar(1000);
    const r = await api("PUT", `/api/r/faq/${antes.id}`, admin, {
      pergunta: "Pergunta nova?",
      resposta: antes.resposta,
      atualizado_em: antes.atualizado_em,
    });
    expect(r.status, r.texto).toBe(200);
    expect(r.json.ordem).toBe(antes.ordem);
  });
});

describe("histórico e desfazer", () => {
  it("lista as versões e devolve o título anterior ao desfazer", async () => {
    const criado = await api("POST", "/api/r/noticias", admin, {
      titulo: "Título original",
      categoria: "G",
      status: "rascunho",
    });
    const id = criado.json.id;
    relogio.avancar(1000);
    const editado = await api("PUT", `/api/r/noticias/${id}`, admin, {
      titulo: "Título novo",
      categoria: "G",
      status: "rascunho",
      atualizado_em: criado.json.atualizado_em,
    });
    expect(editado.json.titulo).toBe("Título novo");

    const versoes = await api("GET", `/api/r/noticias/${id}/versoes`, admin);
    expect(versoes.status).toBe(200);
    const ultima = versoes.json[0];
    expect(ultima.acao).toBe("atualizar");
    expect(ultima.dados_anteriores.titulo).toBe("Título original");

    relogio.avancar(1000);
    const desfeito = await api("POST", `/api/historico/${ultima.id}/desfazer`, admin);
    expect(desfeito.status, desfeito.texto).toBe(200);
    expect(desfeito.json.titulo).toBe("Título original");
    const atual = await api("GET", `/api/r/noticias/${id}`, admin);
    expect(atual.json.titulo).toBe("Título original");
  });

  it("desfaz uma exclusão", async () => {
    const id = await idDe("faq");
    await api("DELETE", `/api/r/faq/${id}`, admin);
    const versoes = await api("GET", `/api/r/faq/${id}/versoes`, admin);
    expect(versoes.json[0].acao).toBe("excluir");
    await api("POST", `/api/historico/${versoes.json[0].id}/desfazer`, admin);
    const lista = await api("GET", "/api/r/faq", admin);
    expect(lista.json.some((x: { id: number }) => x.id === id)).toBe(true);
  });
});

describe("regras de exclusão", () => {
  it("não exclui categoria que tem documentos", async () => {
    const id = await idDe("doc_categorias", "slug = 'convocacoes'");
    const r = await api("DELETE", `/api/r/doc_categorias/${id}`, admin);
    expect(r.status).toBe(409);
    expect(r.json.erro).toBe("Esta categoria tem 3 documentos. Mova-os antes de excluir.");
  });

  it("não exclui item de menu que tem subitens", async () => {
    const id = await idDe("menu", "rotulo = 'Institucional'");
    const r = await api("DELETE", `/api/r/menu/${id}`, admin);
    expect(r.status).toBe(409);
    expect(r.json.erro).toBe("Este item tem 3 subitens. Mova-os antes de excluir.");
  });

  it("não deixa a pessoa excluir o próprio acesso", async () => {
    const eu = await api("GET", "/api/auth/eu", admin);
    const r = await api("DELETE", `/api/r/usuarios/${eu.json.id}`, admin);
    expect(r.status).toBe(409);
    expect(r.json.erro).toBe("Você não pode excluir o seu próprio acesso.");
  });
});

describe("ordem", () => {
  it("reordena os itens", async () => {
    const lista = (await api("GET", "/api/r/faq", admin)).json as Array<{ id: number }>;
    const invertida = [...lista].reverse().map((x) => x.id);
    const r = await api("PUT", "/api/r/faq/ordem", admin, { ids: invertida });
    expect(r.status, r.texto).toBe(200);
    expect(
      ((await api("GET", "/api/r/faq", admin)).json as Array<{ id: number }>).map((x) => x.id),
    ).toEqual(invertida);
  });

  it("recusa reordenar recurso sem ordem e lista inválida", async () => {
    expect((await api("PUT", "/api/r/noticias/ordem", admin, { ids: [1, 2] })).status).toBe(400);
    expect((await api("PUT", "/api/r/faq/ordem", admin, { ids: "x" })).status).toBe(400);
  });
});

describe("lixeira", () => {
  it("lista o que foi excluído e esvazia o que passou de 30 dias", async () => {
    const id = await idDe("faq");
    await api("DELETE", `/api/r/faq/${id}`, admin);
    const lixeira = await api("GET", "/api/lixeira", editor);
    expect(lixeira.status).toBe(200);
    expect(lixeira.json.itens[0]).toMatchObject({ recurso: "faq", id });
    expect(lixeira.json.itens[0].titulo).toBeTruthy();

    relogio.avancar(31 * 24 * 3600 * 1000);
    const depois = await api("GET", "/api/lixeira", editor);
    expect(depois.status, depois.texto).toBe(200);
    expect(depois.json.itens).toHaveLength(0);
    const restante = await env.DB.prepare("SELECT COUNT(*) AS n FROM faq WHERE id = ?")
      .bind(id)
      .first<{ n: number }>();
    expect(restante?.n).toBe(0);
  });
});

describe("configurações", () => {
  it("lê e grava (só administrador) e atualiza o site", async () => {
    const atual = await api("GET", "/api/config", admin);
    expect(atual.status).toBe(200);
    expect(atual.json.telefone).toBe("(73) 0000-0000");
    const r = await api("PUT", "/api/config", admin, { ...atual.json, telefone: "(73) 3333-4444" });
    expect(r.status, r.texto).toBe(200);
    expect((await api("GET", "/api/config", admin)).json.telefone).toBe("(73) 3333-4444");
    expect(await (await app.request("/", {}, env, ctx)).text()).toContain("(73) 3333-4444");
  });

  it("recusa configuração inválida", async () => {
    const r = await api("PUT", "/api/config", admin, { links_uteis: [{ rotulo: "", url: "" }] });
    expect(r.status).toBe(400);
    expect(r.json.erro).toBe("Escreva o nome do link");
  });
});

describe("painel", () => {
  it("resume o que precisa de atenção", async () => {
    const agora = relogio.agora().toISOString();
    await env.DB.prepare(
      "INSERT INTO mensagens (tipo, dados, lida, criado_em, atualizado_em) VALUES ('contato', '{}', 0, ?, ?)",
    )
      .bind(agora, agora)
      .run();
    await api("POST", "/api/r/noticias", admin, {
      titulo: "Rascunho",
      categoria: "G",
      status: "rascunho",
    });
    const r = await api("GET", "/api/painel/resumo", editor);
    expect(r.json).toEqual({ mensagensNaoLidas: 1, noticiasRascunho: 1, proximosEventos: 5 });
  });

  it("entrega os dados da prévia incluindo rascunhos", async () => {
    await api("POST", "/api/r/noticias", admin, {
      titulo: "Só no painel",
      categoria: "G",
      status: "rascunho",
    });
    const previa = await api("GET", "/api/previa/dados", editor);
    expect(previa.status).toBe(200);
    expect(previa.json.noticias.some((n: { titulo: string }) => n.titulo === "Só no painel")).toBe(
      true,
    );
    expect(previa.json.menu.length).toBeGreaterThan(0);
    const publico = await app.request("/noticias", {}, env, ctx);
    expect(await publico.text()).not.toContain("Só no painel");
  });
});

describe("carga inicial", () => {
  it("só roda com o site vazio e só para administrador", async () => {
    expect((await api("POST", "/api/semente", admin)).status).toBe(409);
    await env.DB.prepare('DELETE FROM "menu"').run();
    expect((await api("POST", "/api/semente", editor)).status).toBe(403);
    // limpa o resto do conteúdo semeado para que a semente possa rodar de novo
    for (const t of [
      "fotos",
      "documentos",
      "doc_categorias",
      "albuns",
      "noticias",
      "eventos",
      "diretoria",
      "escolas",
      "paginas",
      "faq",
      "banners",
      "atalhos",
      "config",
    ]) {
      await env.DB.prepare(`DELETE FROM "${t}"`).run();
    }
    const r = await api("POST", "/api/semente", admin);
    expect(r.status, r.texto).toBe(201);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM noticias").first<{ n: number }>();
    expect(n?.n).toBe(6);
  });
});

it("cobre todos os recursos do catálogo", () => {
  const cobertos = new Set([...Object.keys(CASOS), "mensagens"]);
  expect(NOMES_RECURSOS.filter((n) => !cobertos.has(n))).toEqual([]);
});
