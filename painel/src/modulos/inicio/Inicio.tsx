import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { api } from "../../api/cliente";
import { chaves } from "../../api/hooks";
import { useUsuarioLogado } from "../../sessao";
import { Icone, type NomeIcone } from "../../ui/Icone";

type Resumo = { mensagensNaoLidas: number; noticiasRascunho: number; proximosEventos: number };

function Cartao({
  para,
  icone,
  titulo,
  detalhe,
}: {
  para: string;
  icone: NomeIcone;
  titulo: string;
  detalhe?: string | undefined;
}) {
  return (
    <Link
      to={para}
      className="flex items-center gap-4 rounded-xl border border-linha bg-white p-5 transition-shadow hover:shadow-md focus-visible:outline-2"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-vermelho text-white">
        <Icone nome={icone} className="size-6" />
      </span>
      <span>
        <span className="block text-xl font-semibold">{titulo}</span>
        {detalhe && <span className="block text-grafite-2">{detalhe}</span>}
      </span>
    </Link>
  );
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export function Inicio() {
  const { nome } = useUsuarioLogado();
  const resumo = useQuery({
    queryKey: chaves.resumo,
    queryFn: () => api<Resumo>("GET", "/api/painel/resumo"),
  });
  const r = resumo.data;
  const novas = r?.mensagensNaoLidas ?? 0;
  return (
    <section className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-4xl">Olá, {nome.split(" ")[0]}</h1>
        <p className="text-lg text-grafite-2">O que você quer fazer hoje?</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Cartao
          para="/noticias"
          icone="noticias"
          titulo="Escrever notícia"
          detalhe={
            r
              ? r.noticiasRascunho > 0
                ? plural(r.noticiasRascunho, "rascunho esperando", "rascunhos esperando")
                : undefined
              : undefined
          }
        />
        <Cartao
          para="/agenda"
          icone="agenda"
          titulo="Marcar evento"
          detalhe={r ? plural(r.proximosEventos, "evento próximo", "eventos próximos") : undefined}
        />
        <Cartao para="/documentos" icone="documentos" titulo="Enviar documento" />
        <Cartao
          para="/mensagens"
          icone="mensagens"
          titulo={novas > 0 ? `Ver mensagens (${plural(novas, "nova", "novas")})` : "Ver mensagens"}
        />
      </div>
    </section>
  );
}
