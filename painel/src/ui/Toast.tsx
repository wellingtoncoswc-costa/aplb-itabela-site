import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { suave } from "./Animacoes";
import { Botao } from "./Botao";

export const DURACAO_DO_AVISO_MS = 8000;

export type Aviso = {
  texto: string;
  /** Quando existe, o aviso mostra o botão "Desfazer" durante os 8 segundos. */
  desfazer?: () => Promise<void>;
};
type AvisoNaTela = Aviso & { id: number };

const Contexto = createContext<{ mostrar: (aviso: Aviso) => void } | null>(null);

export function useToast() {
  const contexto = useContext(Contexto);
  if (!contexto) throw new Error("useToast precisa estar dentro de <ToastProvider>");
  return contexto;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<AvisoNaTela[]>([]);
  const proximo = useRef(1);
  const relogios = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const fechar = useCallback((id: number) => {
    clearTimeout(relogios.current.get(id));
    relogios.current.delete(id);
    setAvisos((lista) => lista.filter((a) => a.id !== id));
  }, []);

  const mostrar = useCallback(
    (aviso: Aviso) => {
      const id = proximo.current++;
      setAvisos((lista) => [...lista, { ...aviso, id }]);
      relogios.current.set(
        id,
        setTimeout(() => fechar(id), DURACAO_DO_AVISO_MS),
      );
    },
    [fechar],
  );

  useEffect(() => {
    const ativos = relogios.current;
    return () => ativos.forEach(clearTimeout);
  }, []);

  const valor = useMemo(() => ({ mostrar }), [mostrar]);

  const desfazer = async (aviso: AvisoNaTela) => {
    fechar(aviso.id);
    try {
      await aviso.desfazer?.();
    } catch {
      mostrar({ texto: "Não foi possível desfazer. Tente de novo pela lixeira." });
    }
  };

  return (
    <Contexto value={valor}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4"
      >
        <AnimatePresence>
          {avisos.map((aviso) => (
            <motion.div
              key={aviso.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8 }}
              transition={suave}
              className="pointer-events-auto flex items-center gap-4 rounded-lg bg-grafite px-4 py-3 text-white shadow-lg"
            >
              <span>{aviso.texto}</span>
              {aviso.desfazer && (
                <Botao
                  variante="fantasma"
                  className="!text-sol hover:!bg-white/10"
                  onClick={() => desfazer(aviso)}
                >
                  Desfazer
                </Botao>
              )}
              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={() => fechar(aviso.id)}
                className="rounded p-1 text-white/70 hover:text-white"
              >
                ×
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Contexto>
  );
}
