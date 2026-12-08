import { useMutation } from "@tanstack/react-query";
import { api } from "../../api/cliente";
import type { Registro } from "../../api/recursos";
import { Botao } from "../../ui/Botao";
import { useToast } from "../../ui/Toast";

/** O administrador tira esta pessoa de todos os computadores onde ela está com o painel aberto. */
export function EncerrarSessoes({ item }: { item: Registro }) {
  const toast = useToast();
  const encerrar = useMutation({
    mutationFn: () => api("POST", `/api/r/usuarios/${item.id}/encerrar-sessoes`),
    onSuccess: () =>
      toast.mostrar({ texto: "Sessões encerradas. A pessoa precisará entrar de novo." }),
    onError: (e) =>
      toast.mostrar({ texto: e instanceof Error ? e.message : "Não foi possível encerrar." }),
  });
  return (
    <Botao variante="secundario" carregando={encerrar.isPending} onClick={() => encerrar.mutate()}>
      Encerrar sessões
    </Botao>
  );
}
