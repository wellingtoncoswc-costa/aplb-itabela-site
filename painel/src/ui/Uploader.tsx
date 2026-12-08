import { motion } from "motion/react";
import { type DragEvent, useId, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { chaves } from "../api/hooks";
import { enviarMidia, urlDaMidia, useMidias } from "../api/midias";
import { redimensionarImagem } from "../util/redimensionar";
import { Botao } from "./Botao";
import { Icone } from "./Icone";

const LIMITE_PDF = 20 * 1024 * 1024;

type Props = {
  rotulo: string;
  tipo: "imagem" | "pdf";
  /** Número da mídia escolhida, ou nulo. */
  valor: number | null;
  aoMudar: (id: number | null) => void;
  ajuda?: string | undefined;
  erro?: string | undefined;
};

/** Escolha de foto ou PDF: arrastar e soltar ou botão. A foto é reduzida no navegador antes de subir. */
export function Uploader({ rotulo, tipo, valor, aoMudar, ajuda, erro }: Props) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const cliente = useQueryClient();
  const midias = useMidias();
  const [progresso, setProgresso] = useState<number | null>(null);
  const [etapa, setEtapa] = useState("");
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [arrastando, setArrastando] = useState(false);

  const atual = valor === null ? undefined : midias.data?.find((m) => m.id === valor);
  const ehImagem = tipo === "imagem";
  const mensagemErro = erroLocal ?? erro;

  const enviar = async (arquivo: File) => {
    setErroLocal(null);
    if (ehImagem && !/^image\/(jpeg|png|webp)$/.test(arquivo.type)) {
      return setErroLocal("Envie fotos em JPG, PNG ou WebP.");
    }
    if (!ehImagem && arquivo.type !== "application/pdf") {
      return setErroLocal("Envie o documento em PDF.");
    }
    if (!ehImagem && arquivo.size > LIMITE_PDF) {
      return setErroLocal("O PDF passa de 20 MB. Reduza o arquivo e tente de novo.");
    }
    try {
      let paraEnviar = arquivo;
      if (ehImagem) {
        setEtapa("Preparando a foto…");
        setProgresso(0);
        const blob = await redimensionarImagem(arquivo);
        paraEnviar = new File([blob], arquivo.name.replace(/\.[^.]+$/, "") + ".webp", {
          type: blob.type,
        });
      }
      setEtapa("Enviando…");
      const midia = await enviarMidia(paraEnviar, setProgresso);
      await cliente.invalidateQueries({ queryKey: chaves.midias });
      aoMudar(midia.id);
    } catch (e) {
      setErroLocal(e instanceof Error ? e.message : "Não foi possível enviar o arquivo.");
    } finally {
      setProgresso(null);
    }
  };

  const aoSoltar = (e: DragEvent) => {
    e.preventDefault();
    setArrastando(false);
    const arquivo = e.dataTransfer.files[0];
    if (arquivo) void enviar(arquivo);
  };

  return (
    <div className="space-y-1">
      <span id={`${id}-rotulo`} className="block font-semibold">
        {rotulo}
      </span>

      {progresso !== null ? (
        <div className="space-y-2 rounded-md border border-linha bg-white p-4">
          <p className="text-sm text-grafite-2">{etapa}</p>
          <div
            role="progressbar"
            aria-label={`${rotulo}: ${etapa}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progresso}
            className="h-2 overflow-hidden rounded-full bg-linha"
          >
            <motion.div className="h-full bg-vermelho" animate={{ width: `${progresso}%` }} />
          </div>
        </div>
      ) : atual ? (
        <div className="flex items-center gap-3 rounded-md border border-linha bg-white p-3">
          {ehImagem ? (
            <img src={urlDaMidia(atual)} alt="" className="size-16 rounded object-cover" />
          ) : (
            <span className="grid size-16 place-items-center rounded bg-papel text-grafite-2">
              <Icone nome="documentos" className="size-7" />
            </span>
          )}
          <span className="min-w-0 flex-1 truncate">{atual.nome_original}</span>
          <Botao variante="secundario" onClick={() => entrada.current?.click()}>
            Trocar
          </Botao>
          <Botao variante="fantasma" onClick={() => aoMudar(null)}>
            Remover
          </Botao>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setArrastando(true);
          }}
          onDragLeave={() => setArrastando(false)}
          onDrop={aoSoltar}
          className={`flex flex-col items-center gap-2 rounded-md border-2 border-dashed p-6 text-center transition-colors ${
            arrastando ? "border-vermelho bg-vermelho/5" : "border-linha bg-white"
          }`}
        >
          <Icone nome={ehImagem ? "galeria" : "documentos"} className="size-7 text-suave" />
          <p className="text-grafite-2">
            {ehImagem ? "Arraste a foto para cá ou" : "Arraste o PDF para cá ou"}
          </p>
          <Botao variante="secundario" onClick={() => entrada.current?.click()}>
            {ehImagem ? "Escolher foto" : "Escolher PDF"}
          </Botao>
        </div>
      )}

      <input
        ref={entrada}
        type="file"
        hidden
        aria-labelledby={`${id}-rotulo`}
        accept={ehImagem ? "image/jpeg,image/png,image/webp" : "application/pdf"}
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          if (arquivo) void enviar(arquivo);
          e.target.value = "";
        }}
      />
      {ajuda && <p className="text-sm text-suave">{ajuda}</p>}
      {mensagemErro && <p className="text-sm font-medium text-vermelho">{mensagemErro}</p>}
    </div>
  );
}
