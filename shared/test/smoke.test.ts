import { describe, expect, it } from "vitest";
import { VERSAO } from "@aplb/shared";

describe("pacote shared", () => {
  it("expõe a versão do projeto", () => {
    expect(VERSAO).toBe("0.1.0");
  });
});
