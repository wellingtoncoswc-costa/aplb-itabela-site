import { type InputHTMLAttributes, useId } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  rotulo: string;
  /** Mensagem em linguagem simples, mostrada abaixo do campo. */
  erro?: string | undefined;
  ajuda?: string;
};

export function Campo({ rotulo, erro, ajuda, className = "", ...resto }: Props) {
  const id = useId();
  const idErro = `${id}-erro`;
  const idAjuda = `${id}-ajuda`;
  const descricao = [erro ? idErro : null, ajuda ? idAjuda : null].filter(Boolean).join(" ");
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block font-semibold">
        {rotulo}
      </label>
      <input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao || undefined}
        className={`w-full rounded-md border bg-white px-3 py-2 ${
          erro ? "border-vermelho" : "border-linha focus:border-grafite-2"
        } ${className}`}
        {...resto}
      />
      {ajuda && (
        <p id={idAjuda} className="text-sm text-suave">
          {ajuda}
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
