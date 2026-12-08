import { useUsuarioLogado } from "../../sessao";

export function Inicio() {
  const { nome } = useUsuarioLogado();
  return (
    <section className="max-w-2xl space-y-3">
      <h1 className="text-4xl">Olá, {nome.split(" ")[0]}</h1>
      <p className="text-lg text-grafite-2">
        Escolha um assunto na barra ao lado para atualizar o site do núcleo.
      </p>
    </section>
  );
}
