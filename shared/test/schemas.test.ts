import { describe, expect, it } from "vitest";
import {
  atalhoEntradaSchema,
  bannerEntradaSchema,
  documentoEntradaSchema,
  eventoEntradaSchema,
  mensagemPublicaEntradaSchema,
  noticiaEntradaSchema,
  noticiaSchema,
  slugSchema,
  slugify,
  usuarioEntradaSchema,
} from "@aplb/shared/schemas";

const mensagens = (r: { success: boolean; error?: { issues: { message: string }[] } }) =>
  r.success ? [] : (r.error?.issues.map((i) => i.message) ?? []);

const noticiaOk = {
  titulo: "Assembleia geral",
  resumo: "Resumo",
  corpo: "<p>Texto</p>",
  categoria: "Mobilização",
  status: "publicado" as const,
};

describe("slug", () => {
  it("remove acentos e pontuação", () => {
    expect(slugify("Assembleia Geral: Reajuste 2027!")).toBe("assembleia-geral-reajuste-2027");
  });
  it("aceita só minúsculas, números e hífen", () => {
    expect(slugSchema.safeParse("piso-2027").success).toBe(true);
    expect(slugSchema.safeParse("Piso 2027").success).toBe(false);
  });
});

describe("notícia", () => {
  it("pede o título quando vazio", () => {
    expect(mensagens(noticiaEntradaSchema.safeParse({ titulo: "" }))).toContain(
      "Coloque um título para a notícia",
    );
  });
  it("pede data e hora quando agendada sem publicar_em", () => {
    const r = noticiaEntradaSchema.safeParse({ ...noticiaOk, status: "agendado" });
    expect(mensagens(r)).toContain("Escolha a data e a hora da publicação");
  });
  it("aceita notícia válida e aplica os padrões", () => {
    const r = noticiaEntradaSchema.parse(noticiaOk);
    expect(r.destaque).toBe(false);
    expect(r.capa_midia_id).toBeNull();
  });
  it("limita o título a 160 caracteres", () => {
    const r = noticiaEntradaSchema.safeParse({ ...noticiaOk, titulo: "a".repeat(161) });
    expect(mensagens(r)).toContain("O título pode ter no máximo 160 caracteres");
  });
  it("o registro completo exige id, slug e datas de sistema", () => {
    expect(noticiaSchema.safeParse(noticiaOk).success).toBe(false);
  });
});

describe("evento, documento, banner, atalho", () => {
  it("evento exige data no formato AAAA-MM-DD", () => {
    const r = eventoEntradaSchema.safeParse({
      titulo: "Assembleia",
      data: "12/12/2026",
      hora: "18h",
      local: "Câmara",
      status: "publicado",
    });
    expect(mensagens(r)).toContain("Escolha uma data válida");
  });
  it("documento exige número e categoria", () => {
    const r = documentoEntradaSchema.safeParse({ numero: "" });
    expect(mensagens(r)).toContain("Informe o número ou nome do documento");
  });
  it("banner só aceita os três estilos", () => {
    const r = bannerEntradaSchema.safeParse({
      etiqueta: "x",
      titulo: "Título",
      texto: "t",
      botao_texto: "Ver",
      botao_link: "/",
      estilo: "rosa",
      ativo: true,
    });
    expect(r.success).toBe(false);
  });
  it("atalho exige rótulo", () => {
    expect(mensagens(atalhoEntradaSchema.safeParse({ rotulo: "" }))).toContain(
      "Escreva o nome do atalho",
    );
  });
});

describe("mensagem pública", () => {
  const base = {
    tipo: "contato" as const,
    nome: "Maria",
    email: "maria@exemplo.com",
    telefone: "73999990000",
    assunto: "Outro assunto",
    mensagem: "Olá",
    turnstile: "token",
  };
  it("exige o consentimento", () => {
    const r = mensagemPublicaEntradaSchema.safeParse({ ...base, consentimento: false });
    expect(mensagens(r)).toContain("É preciso concordar com o uso dos dados");
  });
  it("confere o e-mail", () => {
    const r = mensagemPublicaEntradaSchema.safeParse({
      ...base,
      email: "maria",
      consentimento: true,
    });
    expect(mensagens(r)).toContain("Confira o e-mail digitado");
  });
  it("aceita envio válido", () => {
    expect(mensagemPublicaEntradaSchema.safeParse({ ...base, consentimento: true }).success).toBe(
      true,
    );
  });
});

describe("usuário", () => {
  it("só aceita os perfis admin e editor", () => {
    const r = usuarioEntradaSchema.safeParse({
      nome: "Ana",
      email: "ana@exemplo.com",
      perfil: "visitante",
      ativo: true,
    });
    expect(r.success).toBe(false);
  });
});

describe("mensagem pública por tipo", () => {
  const base = {
    nome: "Ana",
    email: "ana@exemplo.com",
    telefone: "73999990000",
    consentimento: true,
    turnstile: "t",
  };
  const mensagem = (r: { success: boolean; error?: { issues: Array<{ message: string }> } }) =>
    r.success ? [] : (r.error?.issues.map((i) => i.message) ?? []);

  it("filiação exige escola e situação", () => {
    const r = mensagemPublicaEntradaSchema.safeParse({ ...base, tipo: "filiacao" });
    expect(mensagem(r)).toEqual([
      "Escolha a escola onde trabalha",
      "Escolha a situação: ativo ou aposentado",
    ]);
  });

  it("contato exige assunto e mensagem", () => {
    const r = mensagemPublicaEntradaSchema.safeParse({ ...base, tipo: "contato" });
    expect(mensagem(r)).toEqual(["Escolha o assunto", "Escreva a mensagem"]);
  });

  it("aceita filiação e contato completos", () => {
    expect(
      mensagemPublicaEntradaSchema.safeParse({
        ...base,
        tipo: "filiacao",
        escola: "Escola Centro",
        situacao: "Ativo",
      }).success,
    ).toBe(true);
    expect(
      mensagemPublicaEntradaSchema.safeParse({
        ...base,
        tipo: "contato",
        assunto: "Outro assunto",
        mensagem: "Olá",
      }).success,
    ).toBe(true);
  });
});
