import { type FormEvent, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { ErroApi } from "../../api/cliente";
import { useEntrar, useUsuario } from "../../api/hooks";
import { Botao } from "../../ui/Botao";
import { Campo } from "../../ui/Campo";

export function Login() {
  const { data: usuario } = useUsuario();
  const entrar = useEntrar();
  const { state } = useLocation();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [erros, setErros] = useState<{ email?: string; senha?: string }>({});
  const [erroGeral, setErroGeral] = useState<string | null>(null);

  if (usuario) return <Navigate to="/" replace />;

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const novos = {
      ...(email.trim() === "" ? { email: "Digite seu e-mail" } : {}),
      ...(senha === "" ? { senha: "Digite sua senha" } : {}),
    };
    setErros(novos);
    setErroGeral(null);
    if (Object.keys(novos).length > 0) return;
    entrar.mutate(
      { email: email.trim(), senha },
      {
        onError: (erro) =>
          setErroGeral(
            erro instanceof ErroApi ? erro.mensagem : "Não foi possível entrar. Tente de novo.",
          ),
      },
    );
  };

  return (
    <div className="grid min-h-screen md:grid-cols-[5fr_6fr]">
      <section className="relative flex flex-col justify-between gap-12 bg-vermelho p-8 text-white md:p-12">
        <img
          src="/assets/logo-aplb.png"
          alt="APLB Sindicato"
          className="h-14 w-auto self-start rounded bg-white p-1.5"
        />
        <div className="space-y-4">
          <p className="font-titulo text-5xl leading-none md:text-7xl">
            O site do núcleo,
            <br />
            sempre em dia.
          </p>
          <p className="max-w-sm text-lg text-white/85">
            Publique notícias, avisos e documentos para a categoria em poucos cliques.
          </p>
        </div>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2 bg-sol" />
      </section>

      <section className="grid place-items-center p-6 md:p-12">
        <form onSubmit={enviar} noValidate className="w-full max-w-sm space-y-5">
          <h1 className="text-4xl">Entrar no painel</h1>
          {state?.expirou && (
            <p role="status" className="rounded-md bg-sol/25 px-3 py-2">
              Sua sessão terminou. Entre de novo para continuar.
            </p>
          )}
          <Campo
            rotulo="E-mail"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            erro={erros.email}
          />
          <Campo
            rotulo="Senha"
            type={mostrar ? "text" : "password"}
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            erro={erros.senha}
          />
          <label className="flex items-center gap-2 text-sm text-grafite-2">
            <input
              type="checkbox"
              checked={mostrar}
              onChange={(e) => setMostrar(e.target.checked)}
            />
            Mostrar a senha
          </label>
          {erroGeral && (
            <p
              role="alert"
              className="rounded-md border border-vermelho bg-vermelho/5 px-3 py-2 font-medium text-vermelho"
            >
              {erroGeral}
            </p>
          )}
          <Botao type="submit" grande carregando={entrar.isPending} className="w-full">
            Entrar
          </Botao>
          <p className="text-sm text-suave">
            Esqueceu a senha? Peça a um administrador do painel para criar outra.
          </p>
        </form>
      </section>
    </div>
  );
}
