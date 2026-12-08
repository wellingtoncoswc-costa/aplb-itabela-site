import { useId } from "react";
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

const texto = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** Estrutura comum de rótulo, ajuda e erro para campos que não são <input> simples. */
function Bloco({
  campo,
  erro,
  children,
}: {
  campo: ConfigCampo;
  erro: string | undefined;
  children: (props: { id: string; descricao: string | undefined; invalido: true | undefined }) => React.ReactNode;
}) {
  const id = useId();
  const idErro = `${id}-erro`;
  const idAjuda = `${id}-ajuda`;
  const descricao = [erro ? idErro : null, campo.ajuda ? idAjuda : null].filter(Boolean).join(" ") || undefined;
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
    case "data":
    case "hora":
    case "dataHora":
      return (
        <Campo
          rotulo={campo.rotulo}
          type={campo.tipo === "data" ? "date" : campo.tipo === "hora" ? "time" : "datetime-local"}
          value={texto(valor)}
          onChange={(e) => aoMudar(e.target.value)}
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
              {!(campo.opcoes ?? []).includes(texto(valor)) && <option value="">Escolha uma opção</option>}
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
