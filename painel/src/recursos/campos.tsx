import { useId } from "react";
import { useLista } from "../api/recursos";
import { EditorTexto } from "../ui/EditorTexto";
import { Campo } from "../ui/Campo";
import { Uploader } from "../ui/Uploader";
import type { ConfigCampo } from "./tipos";

type Props = {
  campo: ConfigCampo;
  valor: unknown;
  aoMudar: (valor: unknown) => void;
  erro?: string | undefined;
};

/** Guardamos data e hora em UTC (ISO); a pessoa vê e digita no horário do computador dela. */
const paraLocal = (iso: unknown): string => {
  if (typeof iso !== "string" || iso === "") return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}T${dois(d.getHours())}:${dois(d.getMinutes())}`;
};
const deLocal = (local: string): string | null => {
  const d = new Date(local);
  return local === "" || Number.isNaN(d.getTime()) ? null : d.toISOString();
};

const texto = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** Estrutura comum de rótulo, ajuda e erro para campos que não são <input> simples. */
function Bloco({
  campo,
  erro,
  children,
}: {
  campo: ConfigCampo;
  erro: string | undefined;
  children: (props: {
    id: string;
    descricao: string | undefined;
    invalido: true | undefined;
  }) => React.ReactNode;
}) {
  const id = useId();
  const idErro = `${id}-erro`;
  const idAjuda = `${id}-ajuda`;
  const descricao =
    [erro ? idErro : null, campo.ajuda ? idAjuda : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block font-semibold">
        {campo.rotulo}
      </label>
      {children({ id, descricao, invalido: erro ? true : undefined })}
      {campo.ajuda && (
        <p id={idAjuda} className="text-sm text-suave">
          {campo.ajuda}
        </p>
      )}
      {erro && (
        <p id={idErro} className="text-sm font-medium text-vermelho">
          {erro}
        </p>
      )}
    </div>
  );
}

const CLASSE_CONTROLE = "w-full rounded-md border bg-white px-3 py-2";
const borda = (erro?: string) => (erro ? "border-vermelho" : "border-linha focus:border-grafite-2");

/** Desenha o campo certo para cada tipo da configuração do módulo. */
export function CampoDoRecurso({ campo, valor, aoMudar, erro }: Props) {
  switch (campo.tipo) {
    case "texto":
      return (
        <Campo
          rotulo={campo.rotulo}
          value={texto(valor)}
          onChange={(e) => aoMudar(e.target.value)}
          erro={erro}
          {...(campo.ajuda ? { ajuda: campo.ajuda } : {})}
        />
      );
    case "senha":
      return (
        <Campo
          rotulo={campo.rotulo}
          type="password"
          autoComplete="new-password"
          value={texto(valor)}
          onChange={(e) => aoMudar(e.target.value)}
          erro={erro}
          {...(campo.ajuda ? { ajuda: campo.ajuda } : {})}
        />
      );
    case "referencia":
      return <CampoReferencia campo={campo} valor={valor} aoMudar={aoMudar} erro={erro} />;
    case "data":
    case "hora":
    case "dataHora":
      return (
        <Campo
          rotulo={campo.rotulo}
          type={campo.tipo === "data" ? "date" : campo.tipo === "hora" ? "time" : "datetime-local"}
          value={campo.tipo === "dataHora" ? paraLocal(valor) : texto(valor)}
          onChange={(e) =>
            aoMudar(campo.tipo === "dataHora" ? deLocal(e.target.value) : e.target.value)
          }
          erro={erro}
          {...(campo.ajuda ? { ajuda: campo.ajuda } : {})}
        />
      );
    case "textoLongo":
      return (
        <Bloco campo={campo} erro={erro}>
          {({ id, descricao, invalido }) => (
            <textarea
              id={id}
              rows={4}
              value={texto(valor)}
              onChange={(e) => aoMudar(e.target.value)}
              aria-invalid={invalido}
              aria-describedby={descricao}
              className={`${CLASSE_CONTROLE} ${borda(erro)}`}
            />
          )}
        </Bloco>
      );
    case "selecao":
    case "icone":
      return (
        <Bloco campo={campo} erro={erro}>
          {({ id, descricao, invalido }) => (
            <select
              id={id}
              value={texto(valor)}
              onChange={(e) => aoMudar(e.target.value)}
              aria-invalid={invalido}
              aria-describedby={descricao}
              className={`${CLASSE_CONTROLE} ${borda(erro)}`}
            >
              {!(campo.opcoes ?? []).includes(texto(valor)) && (
                <option value="">Escolha uma opção</option>
              )}
              {(campo.opcoes ?? []).map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          )}
        </Bloco>
      );
    case "booleano":
      return (
        <Bloco campo={campo} erro={erro}>
          {({ id, descricao }) => (
            <input
              id={id}
              type="checkbox"
              checked={Boolean(valor)}
              onChange={(e) => aoMudar(e.target.checked)}
              aria-describedby={descricao}
              className="size-5 accent-vermelho"
            />
          )}
        </Bloco>
      );
    case "rico":
      return (
        <EditorTexto
          rotulo={campo.rotulo}
          valor={texto(valor)}
          aoMudar={aoMudar}
          erro={erro}
          ajuda={campo.ajuda}
        />
      );
    case "imagem":
    case "pdf":
      return (
        <Uploader
          rotulo={campo.rotulo}
          tipo={campo.tipo}
          valor={typeof valor === "number" ? valor : null}
          aoMudar={aoMudar}
          erro={erro}
          ajuda={campo.ajuda}
        />
      );
  }
}

/** Escolha de um item de outra lista (categoria do documento, álbum da foto, item pai do menu). */
function CampoReferencia({ campo, valor, aoMudar, erro }: Props) {
  const ref = campo.referencia;
  const lista = useLista(ref?.recurso ?? "noticias");
  const atual = typeof valor === "number" ? String(valor) : "";
  return (
    <Bloco campo={campo} erro={erro}>
      {({ id, descricao, invalido }) => (
        <select
          id={id}
          value={atual}
          onChange={(e) => aoMudar(e.target.value === "" ? null : Number(e.target.value))}
          aria-invalid={invalido}
          aria-describedby={descricao}
          className={`${CLASSE_CONTROLE} ${borda(erro)}`}
        >
          <option value="">{ref?.opcional ? "Nenhum" : "Escolha uma opção"}</option>
          {(lista.data ?? []).map((r) => (
            <option key={r.id} value={r.id}>
              {String(r[ref?.rotulo ?? "id"] ?? r.id)}
            </option>
          ))}
        </select>
      )}
    </Bloco>
  );
}
