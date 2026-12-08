import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { api } from "../../api/cliente";
import { chaves } from "../../api/hooks";
import { enviarMidia } from "../../api/midias";
import { useLista } from "../../api/recursos";
import { Botao } from "../../ui/Botao";
import { redimensionarImagem } from "../../util/redimensionar";

/** Envia várias fotos de uma vez para um álbum; cada uma é reduzida antes de subir. */
export function EnvioMultiplo() {
  const albuns = useLista("albuns");
  const cliente = useQueryClient();
  const entrada = useRef<HTMLInputElement>(null);
  const [album, setAlbum] = useState("");
  const [andamento, setAndamento] = useState<{ feitas: number; total: number } | null>(null);
  const [falhas, setFalhas] = useState<string[]>([]);

  const enviar = async (arquivos: File[]) => {
    setFalhas([]);
    setAndamento({ feitas: 0, total: arquivos.length });
    const erros: string[] = [];
    for (const [i, f] of arquivos.entries()) {
      try {
        const blob = await redimensionarImagem(f);
        const midia = await enviarMidia(
          new File([blob], f.name.replace(/\.[^.]+$/, "") + ".webp", { type: blob.type }),
        );
        await api("POST", "/api/r/fotos", {
          album_id: Number(album),
          midia_id: midia.id,
          legenda: "",
        });
      } catch {
        erros.push(f.name);
      }
      setAndamento({ feitas: i + 1, total: arquivos.length });
    }
    setFalhas(erros);
    setAndamento(null);
    await Promise.all([
      cliente.invalidateQueries({ queryKey: chaves.recurso("fotos") }),
      cliente.invalidateQueries({ queryKey: chaves.midias }),
      cliente.invalidateQueries({ queryKey: chaves.previa }),
    ]);
  };

  return (
    <div className="space-y-3 rounded-xl border border-linha bg-white p-5">
      <h2 className="text-2xl">Enviar várias fotos</h2>
      <label className="block space-y-1">
        <span className="block font-semibold">Álbum</span>
        <select
          value={album}
          onChange={(e) => setAlbum(e.target.value)}
          className="w-full max-w-sm rounded-md border border-linha bg-white px-3 py-2"
        >
          <option value="">Escolha o álbum</option>
          {(albuns.data ?? []).map((a) => (
            <option key={a.id} value={a.id}>
              {String(a["titulo"])}
            </option>
          ))}
        </select>
      </label>
      <input
        ref={entrada}
        type="file"
        multiple
        hidden
        aria-label="Fotos"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => {
          const arquivos = [...(e.target.files ?? [])];
          e.target.value = "";
          if (arquivos.length > 0) void enviar(arquivos);
        }}
      />
      <Botao disabled={!album || andamento !== null} onClick={() => entrada.current?.click()}>
        Escolher fotos
      </Botao>
      {andamento && (
        <p role="status">
          Enviando foto {Math.min(andamento.feitas + 1, andamento.total)} de {andamento.total}…
        </p>
      )}
      {falhas.length > 0 && (
        <p role="alert" className="text-vermelho">
          Não foi possível enviar: {falhas.join(", ")}. Tente de novo só com essas.
        </p>
      )}
    </div>
  );
}
