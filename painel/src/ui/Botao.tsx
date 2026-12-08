import type { ButtonHTMLAttributes } from "react";

type Variante = "primario" | "secundario" | "perigo" | "fantasma";

const ESTILOS: Record<Variante, string> = {
  primario: "bg-vermelho text-white hover:bg-vermelho-escuro",
  secundario: "bg-white text-grafite border border-linha hover:border-grafite-2",
  perigo: "bg-white text-vermelho border border-vermelho hover:bg-vermelho hover:text-white",
  fantasma: "bg-transparent text-grafite-2 hover:bg-linha",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante;
  /** Mostra o círculo girando e bloqueia novos cliques enquanto o servidor responde. */
  carregando?: boolean;
  grande?: boolean;
};

export function Botao({
  variante = "primario",
  carregando = false,
  grande = false,
  className = "",
  disabled,
  children,
  type = "button",
  ...resto
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        grande ? "px-6 py-3 text-lg" : "px-4 py-2"
      } ${ESTILOS[variante]} ${className}`}
      {...resto}
    >
      {carregando && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}
