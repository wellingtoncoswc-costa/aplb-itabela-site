import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AGORA, dadosExemplo } from "../../shared/test/fixture";
import { aplicarFoco, DURACAO_DO_DESTAQUE_MS, montarPrevia } from "../src/api/previa";
import { Previa } from "../src/ui/Previa";
import { renderizar, simularApi } from "./ajuda";

const TITULO_ORIGINAL = "Dia 12, a categoria decide o reajuste";

function Harness({ foco }: { foco?: string }) {
  const [titulo, setTitulo] = useState(TITULO_ORIGINAL);
  return (
    <>
      <button onClick={() => setTitulo("Título digitado agora")}>mudar</button>
      <Previa
        caminho="/"
        agora={AGORA}
        {...(foco ? { foco } : {})}
        sobrepor={(d) => ({
          ...d,
          banners: d.banners.map((b, i) => (i === 0 ? { ...b, titulo } : b)),
        })}
      />
    </>
  );
}

const srcdoc = () => screen.getByTitle("Prévia do site").getAttribute("srcdoc") ?? "";

beforeEach(() => {
  simularApi({ "GET /api/previa/dados": { corpo: dadosExemplo() } });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("<Previa>", () => {
  it("desenha o site dentro de um iframe isolado assim que os dados chegam", async () => {
    renderizar(<Harness />, "/");
    const iframe = await screen.findByTitle("Prévia do site");
    await waitFor(() => expect(srcdoc()).toContain(TITULO_ORIGINAL));
    expect(iframe).toHaveAttribute("sandbox", "allow-same-origin allow-popups");
  });

  it("só atualiza a prévia 300 ms depois de a pessoa parar de digitar", async () => {
    renderizar(<Harness />, "/");
    await waitFor(() => expect(srcdoc()).toContain(TITULO_ORIGINAL));

    vi.useFakeTimers();
    fireEvent.click(screen.getByText("mudar"));
    act(() => void vi.advanceTimersByTime(299));
    expect(srcdoc()).toContain(TITULO_ORIGINAL);
    expect(srcdoc()).not.toContain("Título digitado agora");
    act(() => void vi.advanceTimersByTime(1));
    expect(srcdoc()).toContain("Título digitado agora");
    expect(srcdoc()).not.toContain(TITULO_ORIGINAL);
  });

  it("alterna entre computador (1280) e celular (390)", async () => {
    renderizar(<Harness />, "/");
    const iframe = await screen.findByTitle("Prévia do site");
    expect(iframe).toHaveStyle({ width: "1280px" });
    expect(screen.getByRole("button", { name: "Computador" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Celular" }));
    expect(iframe).toHaveStyle({ width: "390px" });
    expect(screen.getByRole("button", { name: "Celular" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Computador" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("explica quando a prévia não carrega e permite tentar de novo", async () => {
    simularApi({
      "GET /api/previa/dados": { status: 500, corpo: { erro: "Algo deu errado do nosso lado." } },
    });
    renderizar(<Harness />, "/");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível carregar a prévia",
    );
    expect(screen.getByRole("button", { name: "Tentar de novo" })).toBeInTheDocument();
  });

  it("destaca o trecho em foco quando a prévia termina de carregar", async () => {
    renderizar(<Harness foco="banners:1:titulo" />, "/");
    const iframe = (await screen.findByTitle("Prévia do site")) as HTMLIFrameElement;
    // O jsdom não carrega `srcdoc`; colocamos o trecho na página do iframe e avisamos que terminou de carregar.
    iframe.contentDocument!.body.innerHTML = '<h2 data-edit="banners:1:titulo">Banner</h2>';
    fireEvent.load(iframe);
    const alvo = iframe.contentDocument!.querySelector("[data-edit]")!;
    expect(alvo.classList.contains("previa-destaque")).toBe(true);
  });
});

describe("montarPrevia", () => {
  it("gera o HTML do site em modo prévia, com os trechos editáveis marcados e o estilo do destaque", () => {
    const html = montarPrevia("/", dadosExemplo(), AGORA);
    expect(html).toContain('data-edit="banners:1:titulo"');
    expect(html).toContain(".previa-destaque");
    expect(html).toContain("prefers-reduced-motion");
    expect(html).toContain('<base target="_blank">');
  });

  it("aplica a sobreposição antes de desenhar", () => {
    const html = montarPrevia("/", dadosExemplo(), AGORA, (d) => ({
      ...d,
      config: { ...d.config, telefone: "(73) 9999-8888" },
    }));
    expect(html).toContain("(73) 9999-8888");
  });

  it("mostra a página 'não encontrada' do site para um caminho que não existe", () => {
    expect(montarPrevia("/nao-existe", dadosExemplo(), AGORA)).toContain("Página não encontrada");
  });
});

describe("aplicarFoco", () => {
  const documento = () => {
    const doc = document.implementation.createHTMLDocument("p");
    doc.body.innerHTML =
      '<h3 data-edit="noticias:3:titulo">Título</h3><p data-edit="noticias:3:resumo">x</p>';
    return doc;
  };

  it("rola até o trecho, destaca por 1,2 s e depois tira o destaque", () => {
    vi.useFakeTimers();
    const doc = documento();
    const alvo = doc.querySelector<HTMLElement>('[data-edit="noticias:3:titulo"]')!;
    alvo.scrollIntoView = vi.fn();
    aplicarFoco(doc, "noticias:3:titulo", false);
    expect(alvo.scrollIntoView).toHaveBeenCalledWith({ block: "center", behavior: "smooth" });
    expect(alvo.classList.contains("previa-destaque")).toBe(true);
    vi.advanceTimersByTime(DURACAO_DO_DESTAQUE_MS - 1);
    expect(alvo.classList.contains("previa-destaque")).toBe(true);
    vi.advanceTimersByTime(1);
    expect(alvo.classList.contains("previa-destaque")).toBe(false);
    expect(DURACAO_DO_DESTAQUE_MS).toBe(1200);
  });

  it("rola sem animação para quem pediu menos movimento", () => {
    const doc = documento();
    const alvo = doc.querySelector<HTMLElement>('[data-edit="noticias:3:titulo"]')!;
    alvo.scrollIntoView = vi.fn();
    aplicarFoco(doc, "noticias:3:titulo", true);
    expect(alvo.scrollIntoView).toHaveBeenCalledWith({ block: "center", behavior: "auto" });
  });

  it("não faz nada quando o trecho não existe na página", () => {
    expect(() => aplicarFoco(documento(), "noticias:99:titulo", false)).not.toThrow();
  });
});
