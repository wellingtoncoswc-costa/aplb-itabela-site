import { motion } from "motion/react";
import type { ReactNode } from "react";

/** Curva e duração únicas: tudo no painel se move do mesmo jeito. */
export const suave = { duration: 0.22, ease: [0.22, 1, 0.36, 1] } as const;

/** Entrada da tela ao trocar de módulo. Com "reduzir movimento" ligado, só muda a transparência. */
export function TransicaoDePagina({ chave, children }: { chave: string; children: ReactNode }) {
  return (
    <motion.div
      key={chave}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={suave}
    >
      {children}
    </motion.div>
  );
}

/** Item que aparece na lista com um leve deslize; `indice` escalona a entrada de cada um. */
export function ItemAnimado({
  indice = 0,
  children,
  className,
}: {
  indice?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ ...suave, delay: Math.min(indice, 8) * 0.03 }}
      className={className}
    >
      {children}
    </motion.li>
  );
}
