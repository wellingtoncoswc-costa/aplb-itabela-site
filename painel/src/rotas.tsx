import type { ReactElement } from "react";
import { Route } from "react-router";
import { Configuracoes } from "./modulos/configuracoes/Configuracoes";
import { Galeria } from "./modulos/galeria/Galeria";
import { Inicio } from "./modulos/inicio/Inicio";
import { Lixeira } from "./modulos/lixeira/Lixeira";
import { Mensagens } from "./modulos/mensagens/Mensagens";
import { TelaRecurso } from "./modulos/recursos/TelaRecurso";
import {
  BANNERS_E_ATALHOS,
  CONFIGS,
  DIRETORIA_E_ESCOLAS,
  DOCUMENTOS_E_CATEGORIAS,
} from "./modulos/registro";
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
  {
    caminho: "/noticias",
    rotulo: "Notícias",
    icone: "noticias",
    tela: <TelaRecurso titulo="Notícias" configs={[CONFIGS["noticias"]!]} />,
  },
  {
    caminho: "/agenda",
    rotulo: "Agenda",
    icone: "agenda",
    tela: <TelaRecurso titulo="Agenda" configs={[CONFIGS["eventos"]!]} />,
  },
  {
    caminho: "/documentos",
    rotulo: "Documentos",
    icone: "documentos",
    tela: <TelaRecurso titulo="Documentos" configs={DOCUMENTOS_E_CATEGORIAS} />,
  },
  { caminho: "/galeria", rotulo: "Galeria", icone: "galeria", tela: <Galeria /> },
  {
    caminho: "/diretoria",
    rotulo: "Diretoria",
    icone: "diretoria",
    tela: <TelaRecurso titulo="Diretoria" configs={DIRETORIA_E_ESCOLAS} />,
  },
  {
    caminho: "/paginas",
    rotulo: "Páginas",
    icone: "paginas",
    tela: <TelaRecurso titulo="Páginas" configs={[CONFIGS["paginas"]!]} />,
  },
  {
    caminho: "/banners",
    rotulo: "Banners e atalhos",
    icone: "banners",
    tela: <TelaRecurso titulo="Banners e atalhos" configs={BANNERS_E_ATALHOS} />,
  },
  {
    caminho: "/menu",
    rotulo: "Menu",
    icone: "menu",
    admin: true,
    tela: <TelaRecurso titulo="Menu do site" configs={[CONFIGS["menu"]!]} />,
  },
  {
    caminho: "/duvidas",
    rotulo: "Dúvidas frequentes",
    icone: "duvidas",
    tela: <TelaRecurso titulo="Dúvidas frequentes" configs={[CONFIGS["faq"]!]} />,
  },
  { caminho: "/mensagens", rotulo: "Mensagens", icone: "mensagens", tela: <Mensagens /> },
  {
    caminho: "/usuarios",
    rotulo: "Usuários",
    icone: "usuarios",
    admin: true,
    tela: <TelaRecurso titulo="Usuários" configs={[CONFIGS["usuarios"]!]} />,
  },
  {
    caminho: "/configuracoes",
    rotulo: "Configurações",
    icone: "config",
    admin: true,
    tela: <Configuracoes />,
  },
  { caminho: "/lixeira", rotulo: "Lixeira", icone: "lixeira", tela: <Lixeira /> },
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
