import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Registro } from "../src/api/recursos";
import { FormRecurso } from "../src/recursos/FormRecurso";
import type { ConfigModulo } from "../src/recursos/tipos";
import { rascunhoLocal } from "../src/util/rascunho-local";
import { renderizar, simularApi } from "./ajuda";

const CONFIG: ConfigModulo = {
  recurso: "noticias",
  titulo: "Notícias",
  singular: "notícia",
  campos: [
    { nome: "titulo", rotulo: "Título", tipo: "texto" },
    { nome: "categoria", rotulo: "Categoria", tipo: "texto" },
    {
      nome: "resumo",
      rotulo: "Resumo",
      tipo: "textoLongo",
      ajuda: "Aparece na lista de notícias.",
    },
    { nome: "status", rotulo: "Situação", tipo: "selecao", opcoes: ["rascunho", "publicado"] },
  ],
  colunasLista: ["titulo", "categoria"],
  ordenavel: false,
  perfil: "editor",
  caminhoPrevia: (item) => (item.slug ? `/noticias/${item.slug}` : "/noticias"),
  sobreporPrevia: (d) => d,
};

const EXISTENTE: Registro = {
  id: 7,
  titulo: "Assembleia geral",
  categoria: "Mobilização",
  resumo: "",
  status: "publicado",
  slug: "assembleia-geral",
  atualizado_em: "2026-12-08T10:00:00.000Z",
};

const base = () => ({
  aoSalvar: vi.fn(),
  aoCancelar: vi.fn(),
  aoExcluir: vi.fn(),
  aoRecarregar: vi.fn(),
});

beforeEach(() => localStorage.clear());
afterEach(() => vi.unstubAllGlobals());

describe("<FormRecurso>", () => {
  it("mostra cada erro do servidor, em português, no campo certo", async () => {
    simularApi({
      "POST /api/r/noticias": {
        status: 400,
        corpo: {
          erro: "Coloque um título para a notícia",
          campos: {
            titulo: "Coloque um título para a notícia",
            categoria: "Escolha uma categoria",
          },
        },
      },
    });
    renderizar(<FormRecurso config={CONFIG} {...base()} />, "/");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    const titulo = await screen.findByLabelText("Título");
    await waitFor(() => expect(titulo).toHaveAttribute("aria-invalid", "true"));
    expect(titulo).toHaveAccessibleDescription("Coloque um título para a notícia");
    expect(screen.getByLabelText("Categoria")).toHaveAccessibleDescription("Escolha uma categoria");
    expect(screen.getByLabelText("Resumo")).toHaveAccessibleDescription(
      "Aparece na lista de notícias.",
    );
  });

  it("Publicar e Salvar rascunho mandam a situação certa; novo item usa POST", async () => {
    const pedidos = simularApi({
      "POST /api/r/noticias": { status: 201, corpo: { ...EXISTENTE, id: 9 } },
    });
    const props = base();
    renderizar(<FormRecurso config={CONFIG} {...props} />, "/");
    await userEvent.type(screen.getByLabelText("Título"), "Nova");
    await userEvent.type(screen.getByLabelText("Categoria"), "Geral");
    await userEvent.click(screen.getByRole("button", { name: "Salvar rascunho" }));
    await waitFor(() => expect(props.aoSalvar).toHaveBeenCalledTimes(1));
    expect(pedidos.find((p) => p.metodo === "POST")?.corpo).toMatchObject({
      titulo: "Nova",
      categoria: "Geral",
      status: "rascunho",
    });
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    await waitFor(() => expect(props.aoSalvar).toHaveBeenCalledTimes(2));
    expect(pedidos.filter((p) => p.metodo === "POST")[1]?.corpo).toMatchObject({
      status: "publicado",
    });
  });

  it("edição usa PUT com a versão que a pessoa viu e não manda campos de sistema", async () => {
    const pedidos = simularApi({
      "PUT /api/r/noticias/7": { corpo: { ...EXISTENTE, titulo: "Novo título" } },
    });
    renderizar(<FormRecurso config={CONFIG} item={EXISTENTE} {...base()} />, "/");
    const titulo = screen.getByLabelText("Título");
    await userEvent.clear(titulo);
    await userEvent.type(titulo, "Novo título");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    await waitFor(() => expect(pedidos.some((p) => p.metodo === "PUT")).toBe(true));
    const corpo = pedidos.find((p) => p.metodo === "PUT")?.corpo as Record<string, unknown>;
    expect(corpo).toMatchObject({
      titulo: "Novo título",
      atualizado_em: "2026-12-08T10:00:00.000Z",
    });
    expect(corpo).not.toHaveProperty("id");
    expect(corpo).not.toHaveProperty("slug");
  });

  it("avisa quando outra pessoa mexeu no item e oferece Recarregar", async () => {
    simularApi({
      "PUT /api/r/noticias/7": {
        status: 409,
        corpo: {
          erro: "Outra pessoa alterou este item. Recarregue para ver a versão atual.",
          codigo: "versao_desatualizada",
        },
      },
    });
    const props = base();
    renderizar(<FormRecurso config={CONFIG} item={EXISTENTE} {...props} />, "/");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    const aviso = await screen.findByRole("alert");
    expect(aviso).toHaveTextContent("Outra pessoa alterou este item.");
    await userEvent.click(screen.getByRole("button", { name: "Recarregar" }));
    expect(props.aoRecarregar).toHaveBeenCalled();
  });

  it("outros conflitos (ex.: endereço repetido) mostram a mensagem sem o botão Recarregar", async () => {
    simularApi({
      "PUT /api/r/noticias/7": {
        status: 409,
        corpo: { erro: "Já existe um item com este nome ou endereço." },
      },
    });
    renderizar(<FormRecurso config={CONFIG} item={EXISTENTE} {...base()} />, "/");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Já existe um item");
    expect(screen.queryByRole("button", { name: "Recarregar" })).not.toBeInTheDocument();
  });

  it("guarda o que foi digitado quando a sessão expira e devolve ao reabrir", async () => {
    simularApi({
      "POST /api/r/noticias": {
        status: 401,
        corpo: { erro: "Entre com seu e-mail e senha para continuar." },
      },
    });
    const primeira = renderizar(<FormRecurso config={CONFIG} {...base()} />, "/");
    await userEvent.type(screen.getByLabelText("Título"), "Texto que não pode se perder");
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("O que você escreveu foi guardado");
    expect(rascunhoLocal.ler("noticias:novo")).toMatchObject({
      titulo: "Texto que não pode se perder",
    });
    primeira.unmount();

    renderizar(<FormRecurso config={CONFIG} {...base()} />, "/");
    expect(screen.getByLabelText("Título")).toHaveValue("Texto que não pode se perder");
    expect(screen.getByText(/Recuperamos o que você tinha digitado/)).toBeInTheDocument();
  });

  it("Descartar rascunho volta ao original e apaga a cópia local", async () => {
    rascunhoLocal.salvar("noticias:7", { ...EXISTENTE, titulo: "Rascunho antigo" });
    renderizar(<FormRecurso config={CONFIG} item={EXISTENTE} {...base()} />, "/");
    expect(screen.getByLabelText("Título")).toHaveValue("Rascunho antigo");
    await userEvent.click(screen.getByRole("button", { name: "Descartar rascunho" }));
    expect(screen.getByLabelText("Título")).toHaveValue("Assembleia geral");
    expect(rascunhoLocal.ler("noticias:7")).toBeNull();
  });

  it("apaga a cópia local depois de salvar com sucesso", async () => {
    simularApi({ "PUT /api/r/noticias/7": { corpo: EXISTENTE } });
    renderizar(<FormRecurso config={CONFIG} item={EXISTENTE} {...base()} />, "/");
    await userEvent.type(screen.getByLabelText("Título"), "!");
    expect(rascunhoLocal.ler("noticias:7")).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Publicar" }));
    await waitFor(() => expect(rascunhoLocal.ler("noticias:7")).toBeNull());
  });

  it("avisa a prévia do que está sendo digitado e de qual campo", async () => {
    const aoMudar = vi.fn();
    renderizar(<FormRecurso config={CONFIG} item={EXISTENTE} {...base()} aoMudar={aoMudar} />, "/");
    await userEvent.type(screen.getByLabelText("Categoria"), "X");
    const ultima = aoMudar.mock.calls.at(-1)!;
    expect(ultima[0]).toMatchObject({ categoria: "MobilizaçãoX" });
    expect(ultima[1]).toBe("noticias:7:categoria");
  });

  it("move para a lixeira depois de confirmar e oferece Desfazer", async () => {
    const pedidos = simularApi({
      "DELETE /api/r/noticias/7": { corpo: { ok: true } },
      "POST /api/r/noticias/7/restaurar": { corpo: EXISTENTE },
    });
    const props = base();
    renderizar(<FormRecurso config={CONFIG} item={EXISTENTE} {...props} />, "/");
    await userEvent.click(screen.getByRole("button", { name: "Mover para a lixeira" }));
    const janela = await screen.findByRole("dialog");
    expect(janela).toHaveTextContent("Assembleia geral");
    fireEvent.click(screen.getAllByRole("button", { name: "Mover para a lixeira" }).at(-1)!);
    await waitFor(() => expect(props.aoExcluir).toHaveBeenCalled());
    expect(pedidos.some((p) => p.metodo === "DELETE")).toBe(true);
    await userEvent.click(await screen.findByRole("button", { name: "Desfazer" }));
    await waitFor(() =>
      expect(pedidos.some((p) => p.caminho === "/api/r/noticias/7/restaurar")).toBe(true),
    );
  });

  it("item novo não tem botão de lixeira; Cancelar descarta o rascunho local", async () => {
    const props = base();
    renderizar(<FormRecurso config={CONFIG} {...props} />, "/");
    expect(screen.queryByRole("button", { name: "Mover para a lixeira" })).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText("Título"), "abc");
    expect(rascunhoLocal.ler("noticias:novo")).not.toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(props.aoCancelar).toHaveBeenCalled();
    expect(rascunhoLocal.ler("noticias:novo")).toBeNull();
  });

  it("campo com valor padrão (ex.: 'Pode entrar') já nasce marcado e é enviado assim", async () => {
    const config: ConfigModulo = {
      ...CONFIG,
      campos: [
        { nome: "titulo", rotulo: "Título", tipo: "texto" },
        { nome: "ativo", rotulo: "Mostrar no site", tipo: "booleano", padrao: true },
      ],
    };
    const pedidos = simularApi({
      "POST /api/r/noticias": { status: 201, corpo: { ...EXISTENTE, id: 11 } },
    });
    renderizar(<FormRecurso config={config} {...base()} />, "/");
    expect(screen.getByLabelText("Mostrar no site")).toBeChecked();
    await userEvent.type(screen.getByLabelText("Título"), "Aviso");
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(pedidos.some((p) => p.metodo === "POST")).toBe(true));
    expect(pedidos.find((p) => p.metodo === "POST")?.corpo).toMatchObject({ ativo: true });
  });

  it("nunca guarda senha digitada na cópia local do rascunho", async () => {
    const config: ConfigModulo = {
      ...CONFIG,
      recurso: "usuarios",
      campos: [
        { nome: "nome", rotulo: "Nome", tipo: "texto" },
        { nome: "senha", rotulo: "Senha", tipo: "senha" },
      ],
    };
    renderizar(<FormRecurso config={config} {...base()} />, "/");
    await userEvent.type(screen.getByLabelText("Nome"), "Ana");
    await userEvent.type(screen.getByLabelText("Senha"), "segredo-bem-longo-91");
    const guardado = JSON.stringify(rascunhoLocal.ler("usuarios:novo"));
    expect(guardado).toContain("Ana");
    expect(guardado).not.toContain("segredo");
    expect(JSON.stringify(Object.entries(localStorage))).not.toContain("segredo");
  });
});
