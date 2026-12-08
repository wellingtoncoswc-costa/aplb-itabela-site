import { useRef, useState } from "react";
import { ErroApi } from "../api/cliente";
import { type Registro, useExcluir, useRestaurar, useSalvar } from "../api/recursos";
import { Botao } from "../ui/Botao";
import { Modal } from "../ui/Modal";
import { useToast } from "../ui/Toast";
import { rascunhoLocal } from "../util/rascunho-local";
import { CampoDoRecurso } from "./campos";
import type { ConfigModulo, TipoCampo, Valores } from "./tipos";

type Props = {
  config: ConfigModulo;
  /** Item existente; sem ele o formulário cria um novo. */
  item?: Registro | undefined;
  aoSalvar: (registro: Registro) => void;
  aoCancelar: () => void;
  aoExcluir: () => void;
  aoRecarregar: () => void;
  /** Avisa a prévia do que a pessoa digitou e de qual campo, para destacar no site. */
  aoMudar?: ((valores: Valores & { id?: number }, foco: string) => void) | undefined;
};

const MSG_SESSAO =
  "Sua sessão terminou. O que você escreveu foi guardado neste computador; entre de novo e abra este item para continuar.";

type Aviso = { texto: string; recarregar: boolean };

const VAZIO: Record<TipoCampo, unknown> = {
  texto: "",
  textoLongo: "",
  rico: "",
  data: "",
  hora: "",
  dataHora: null,
  selecao: "",
  icone: "",
  senha: "",
  booleano: false,
  imagem: null,
  pdf: null,
  referencia: null,
};

function valoresIniciais(config: ConfigModulo, item: Registro | undefined): Valores {
  const v: Valores = {};
  for (const c of config.campos) v[c.nome] = item?.[c.nome] ?? c.padrao ?? VAZIO[c.tipo];
  return v;
}

/** Formulário único para todos os módulos: os campos vêm da configuração do módulo. */
export function FormRecurso({
  config,
  item,
  aoSalvar,
  aoCancelar,
  aoExcluir,
  aoRecarregar,
  aoMudar,
}: Props) {
  const chave = `${config.recurso}:${item?.id ?? "novo"}`;
  const original = useRef(valoresIniciais(config, item));
  const [recuperado, setRecuperado] = useState(() => rascunhoLocal.ler(chave) !== null);
  const [valores, setValores] = useState<Valores>(() => {
    const guardado = rascunhoLocal.ler(chave);
    if (!guardado) return original.current;
    const v: Valores = { ...original.current };
    for (const c of config.campos) if (c.nome in guardado) v[c.nome] = guardado[c.nome];
    return v;
  });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  const salvar = useSalvar(config.recurso);
  const excluir = useExcluir(config.recurso);
  const restaurar = useRestaurar(config.recurso);
  const toast = useToast();

  const temStatus = config.campos.some((c) => c.nome === "status");
  const titulo = String(item?.[config.colunasLista[0] ?? ""] ?? config.singular);

  const mudar = (nome: string, valor: unknown) => {
    const proximos = { ...valores, [nome]: valor };
    setValores(proximos);
    setRecuperado(false);
    setErros((e) => {
      if (!(nome in e)) return e;
      const { [nome]: _, ...resto } = e;
      return resto;
    });
    // Senha nunca vai para o armazenamento do navegador, nem como rascunho.
    const semSenhas = Object.fromEntries(
      Object.entries(proximos).filter(
        ([k]) => config.campos.find((c) => c.nome === k)?.tipo !== "senha",
      ),
    );
    rascunhoLocal.salvar(chave, semSenhas);
    aoMudar?.(
      { ...proximos, ...(item ? { id: item.id, slug: item.slug } : {}) },
      `${config.recurso}:${item?.id ?? "novo"}:${config.campos.find((c) => c.nome === nome)?.editFoco ?? nome}`,
    );
  };

  const enviar = async (status?: "rascunho" | "publicado") => {
    setAviso(null);
    setErros({});
    const corpo: Record<string, unknown> = { ...valores };
    for (const c of config.campos) {
      if (c.tipo === "senha" && corpo[c.nome] === "") delete corpo[c.nome];
      if (c.tipo === "dataHora" && corpo[c.nome] === "") corpo[c.nome] = null;
    }
    if (status) {
      // Notícia com data de publicação preenchida e botão Publicar fica agendada.
      const agendar = status === "publicado" && Boolean(corpo["publicar_em"]);
      corpo["status"] = agendar ? "agendado" : status;
    }
    if (item) corpo["atualizado_em"] = item.atualizado_em;
    try {
      const registro = await salvar.mutateAsync({ id: item?.id, corpo });
      rascunhoLocal.limpar(chave);
      aoSalvar(registro);
    } catch (e) {
      if (!(e instanceof ErroApi))
        return setAviso({ texto: "Não foi possível salvar. Tente de novo.", recarregar: false });
      if (e.status === 401) return setAviso({ texto: MSG_SESSAO, recarregar: false });
      if (e.campos) setErros(e.campos);
      setAviso({
        texto: e.campos ? "Confira os campos marcados em vermelho." : e.message,
        recarregar: e.status === 409 && e.codigo === "versao_desatualizada",
      });
    }
  };

  const moverParaLixeira = async () => {
    if (!item) return;
    setConfirmando(false);
    try {
      await excluir.mutateAsync(item.id);
      rascunhoLocal.limpar(chave);
      toast.mostrar({
        texto: `“${titulo}” foi para a lixeira.`,
        desfazer: async () => {
          await restaurar.mutateAsync(item.id);
        },
      });
      aoExcluir();
    } catch (e) {
      setAviso({
        texto: e instanceof Error ? e.message : "Não foi possível mover para a lixeira.",
        recarregar: false,
      });
    }
  };

  const descartarRascunho = () => {
    rascunhoLocal.limpar(chave);
    setValores(original.current);
    setRecuperado(false);
    aoMudar?.(
      { ...original.current, ...(item ? { id: item.id, slug: item.slug } : {}) },
      `${config.recurso}:${item?.id ?? "novo"}`,
    );
  };

  const cancelar = () => {
    rascunhoLocal.limpar(chave);
    aoCancelar();
  };

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void enviar(temStatus ? "publicado" : undefined);
      }}
      className="space-y-5"
    >
      {recuperado && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-md bg-sol/20 p-3">
          <span>Recuperamos o que você tinha digitado e não foi salvo.</span>
          <Botao variante="secundario" onClick={descartarRascunho}>
            Descartar rascunho
          </Botao>
        </div>
      )}

      {config.campos
        .filter((c) => !(temStatus && c.nome === "status"))
        .map((c) => (
          <CampoDoRecurso
            key={c.nome}
            campo={c}
            valor={valores[c.nome]}
            aoMudar={(v) => mudar(c.nome, v)}
            erro={erros[c.nome]}
          />
        ))}

      {aviso && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 rounded-md border border-vermelho bg-vermelho/5 p-3 text-vermelho"
        >
          <span className="font-medium">{aviso.texto}</span>
          {aviso.recarregar && (
            <Botao variante="secundario" onClick={aoRecarregar}>
              Recarregar
            </Botao>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t border-linha pt-4">
        {temStatus ? (
          <>
            <Botao type="submit" carregando={salvar.isPending}>
              Publicar
            </Botao>
            <Botao
              variante="secundario"
              disabled={salvar.isPending}
              onClick={() => void enviar("rascunho")}
            >
              Salvar rascunho
            </Botao>
          </>
        ) : (
          <Botao type="submit" carregando={salvar.isPending}>
            Salvar
          </Botao>
        )}
        <Botao variante="fantasma" onClick={cancelar}>
          Cancelar
        </Botao>
        {item && config.Acoes && <config.Acoes item={item} />}
        {item && (
          <Botao variante="perigo" className="ml-auto" onClick={() => setConfirmando(true)}>
            Mover para a lixeira
          </Botao>
        )}
      </div>

      <Modal
        aberto={confirmando}
        titulo={`Mover “${titulo}” para a lixeira?`}
        onFechar={() => setConfirmando(false)}
        rodape={
          <>
            <Botao variante="fantasma" onClick={() => setConfirmando(false)}>
              Voltar
            </Botao>
            <Botao variante="perigo" onClick={() => void moverParaLixeira()}>
              Mover para a lixeira
            </Botao>
          </>
        }
      >
        <p>O item sai do site na hora. Você tem 30 dias para trazer de volta pela Lixeira.</p>
      </Modal>
    </form>
  );
}
