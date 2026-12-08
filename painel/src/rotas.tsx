import type { ReactElement } from "react";
import { Route } from "react-router";
import { Inicio } from "./modulos/inicio/Inicio";
import { SoAdministrador } from "./sessao";
import type { NomeIcone } from "./ui/Icone";

export type Modulo = {
  caminho: string;
  rotulo: string;
  icone: NomeIcone;
  /** Só o administrador vê e acessa. */
  admin?: boolean;
  /** Tela do módulo; sem ela, aparece o aviso de módulo ainda não disponível. */
  tela?: ReactElement;
};

/** A ordem daqui é a ordem da barra lateral. */
export const MODULOS: Modulo[] = [
  { caminho: "/", rotulo: "Início", icone: "inicio", tela: <Inicio /> },
  { caminho: "/noticias", rotulo: "Notícias", icone: "noticias" },
  { caminho: "/agenda", rotulo: "Agenda", icone: "agenda" },
  { caminho: "/documentos", rotulo: "Documentos", icone: "documentos" },
  { caminho: "/galeria", rotulo: "Galeria", icone: "galeria" },
  { caminho: "/diretoria", rotulo: "Diretoria", icone: "diretoria" },
  { caminho: "/paginas", rotulo: "Páginas", icone: "paginas" },
  { caminho: "/banners", rotulo: "Banners e atalhos", icone: "banners" },
  { caminho: "/menu", rotulo: "Menu", icone: "menu", admin: true },
  { caminho: "/duvidas", rotulo: "Dúvidas frequentes", icone: "duvidas" },
  { caminho: "/mensagens", rotulo: "Mensagens", icone: "mensagens" },
  { caminho: "/usuarios", rotulo: "Usuários", icone: "usuarios", admin: true },
  { caminho: "/configuracoes", rotulo: "Configurações", icone: "config", admin: true },
  { caminho: "/lixeira", rotulo: "Lixeira", icone: "lixeira" },
];

function EmBreve({ rotulo }: { rotulo: string }) {
  return (
    <section className="max-w-xl space-y-2">
      <h1 className="text-4xl">{rotulo}</h1>
      <p className="text-suave">Esta área ainda está sendo preparada.</p>
    </section>
  );
}

/** Uma rota por módulo, dentro da casca do painel. */
export function rotasDosModulos(): ReactElement[] {
  return MODULOS.map((m) => {
    const tela = m.tela ?? <EmBreve rotulo={m.rotulo} />;
    const elemento = m.admin ? <SoAdministrador>{tela}</SoAdministrador> : tela;
    return m.caminho === "/" ? (
      <Route key={m.caminho} index element={elemento} />
    ) : (
      <Route key={m.caminho} path={`${m.caminho.slice(1)}/*`} element={elemento} />
    );
  });
}
