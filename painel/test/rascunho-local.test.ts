import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rascunhoLocal } from "../src/util/rascunho-local";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("rascunhoLocal", () => {
  it("guarda, lê e apaga", () => {
    rascunhoLocal.salvar("noticias:novo", { titulo: "Oi" });
    expect(rascunhoLocal.ler("noticias:novo")).toEqual({ titulo: "Oi" });
    rascunhoLocal.limpar("noticias:novo");
    expect(rascunhoLocal.ler("noticias:novo")).toBeNull();
  });

  it("devolve nulo para o que não existe ou está corrompido", () => {
    expect(rascunhoLocal.ler("nada")).toBeNull();
    localStorage.setItem("painel:rascunho:ruim", "{não é json");
    expect(rascunhoLocal.ler("ruim")).toBeNull();
  });

  it("não quebra quando o navegador bloqueia o armazenamento", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("cheio");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("bloqueado");
    });
    expect(() => rascunhoLocal.salvar("a", { x: 1 })).not.toThrow();
    expect(rascunhoLocal.ler("a")).toBeNull();
  });
});
