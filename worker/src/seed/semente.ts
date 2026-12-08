import { D1Repositorio } from "../infra/d1-repository";
import { type Relogio, RelogioSistema } from "../infra/clock";
import { RECURSOS, type NomeRecurso } from "../repos/recursos";

/** Dados fictícios do protótipo aprovado. O site já nasce preenchido; a diretoria troca aos poucos. */

const NOTICIAS = [
  [
    "assembleia-dezembro",
    "Mobilização",
    "2026-12-04",
    "Assembleia geral discute proposta de reajuste para 2027",
    "A categoria se reúne no dia 12 para avaliar a proposta apresentada pela Secretaria Municipal de Educação.",
    [
      "A direção do núcleo convoca professoras, professores e coordenadores pedagógicos da rede municipal para a assembleia geral do dia 12 de dezembro, às 18h, no auditório da Câmara Municipal.",
      "Na pauta estão a proposta de reajuste para 2027, o calendário de pagamento do terço de férias e a eleição de representantes por escola.",
      "A participação de cada trabalhador da educação é fundamental para que a decisão da assembleia represente a categoria.",
    ],
  ],
  [
    "piso-2027",
    "Piso salarial",
    "2026-11-28",
    "Entenda como o novo piso nacional afeta os salários em Itabela",
    "O núcleo preparou um resumo com os valores por nível e referência do plano de carreira.",
    [
      "Com a atualização do piso nacional do magistério, os valores da tabela municipal precisam ser revistos. O núcleo calculou o impacto em cada nível do plano de carreira.",
      "A tabela completa está disponível na área de Legislação, em Piso salarial.",
    ],
  ],
  [
    "jornada-pedagogica",
    "Formação",
    "2026-11-19",
    "Núcleo participa da organização da Jornada Pedagógica 2027",
    "A APLB garantiu um dia de formação sobre saúde do professor na programação oficial.",
    [
      "Representantes do núcleo se reuniram com a Secretaria de Educação para definir a programação da Jornada Pedagógica.",
      "Entre os temas confirmados está uma palestra sobre saúde mental e prevenção do adoecimento docente.",
    ],
  ],
  [
    "representantes",
    "Organização",
    "2026-11-10",
    "Abertas as inscrições para representantes por escola",
    "Cada unidade escolar poderá eleger um representante sindical para o biênio 2027–2028.",
    [
      "As inscrições vão até 30 de novembro e podem ser feitas na sede do núcleo ou pelo formulário de contato do site.",
      "O representante por escola leva as demandas da unidade à direção do núcleo e participa do conselho de representantes.",
    ],
  ],
  [
    "plano-carreira",
    "Plano de carreira",
    "2026-10-30",
    "Comissão do plano de carreira entrega relatório à Câmara",
    "Documento reúne as propostas da categoria para atualizar o Estatuto do Magistério.",
    [
      "Depois de seis reuniões, a comissão paritária concluiu o relatório com as propostas de atualização do plano de carreira.",
      "O documento foi protocolado na Câmara Municipal e está disponível na área de Publicações.",
    ],
  ],
  [
    "dia-professor",
    "Eventos",
    "2026-10-16",
    "Confraternização do Dia do Professor reúne mais de 200 educadores",
    "O encontro aconteceu no Clube Social de Itabela, com homenagens aos aposentados da rede.",
    [
      "A confraternização contou com apresentações culturais e homenagens a professores aposentados.",
      "As fotos do evento estão na Galeria.",
    ],
  ],
] as const;

const EVENTOS = [
  ["2026-12-12", "18h", "Assembleia geral da categoria", "Auditório da Câmara Municipal"],
  ["2026-12-16", "9h", "Reunião com a Secretaria de Educação", "Secretaria Municipal de Educação"],
  ["2026-12-19", "16h", "Confraternização de fim de ano", "Sede do núcleo"],
  ["2027-01-20", "8h", "Plantão de atendimento aos filiados", "Sede do núcleo"],
  ["2027-02-02", "8h", "Jornada Pedagógica 2027", "Escola Municipal Centro"],
] as const;

type Grupo = "Publicações" | "Transparência" | "Legislação";
const CATEGORIAS: Array<[Grupo, string, string]> = [
  ["Publicações", "Convocações", "convocacoes"],
  ["Publicações", "Atas de assembleia", "atas"],
  ["Publicações", "Editais", "editais"],
  ["Publicações", "Informativos", "informativos"],
  ["Publicações", "Ofícios", "oficios"],
  ["Transparência", "Prestação de contas", "prestacao-de-contas"],
  ["Transparência", "Balancetes", "balancetes"],
  ["Transparência", "Relatórios da gestão", "relatorios"],
  ["Legislação", "Estatuto da APLB", "estatuto"],
  ["Legislação", "Estatuto do Magistério de Itabela", "estatuto-magisterio"],
  ["Legislação", "Plano de carreira", "plano-de-carreira"],
  ["Legislação", "Piso salarial", "piso"],
  ["Legislação", "Decretos e portarias", "decretos"],
];

const DOCUMENTOS: Record<string, Array<[string, string, string]>> = {
  convocacoes: [
    [
      "Edital de convocação 012/2026",
      "2026-12-04",
      "Convoca assembleia geral ordinária para 12/12/2026",
    ],
    ["Edital de convocação 011/2026", "2026-10-02", "Convoca assembleia sobre o plano de carreira"],
    [
      "Edital de convocação 010/2026",
      "2026-08-14",
      "Convoca assembleia para eleição da comissão paritária",
    ],
  ],
  atas: [
    ["Ata 009/2026", "2026-10-09", "Assembleia geral: aprovação do relatório do plano de carreira"],
    ["Ata 008/2026", "2026-08-21", "Assembleia geral: eleição da comissão paritária"],
    ["Ata 007/2026", "2026-05-15", "Assembleia geral: campanha salarial 2026"],
  ],
  editais: [
    ["Edital 004/2026", "2026-11-10", "Eleição de representantes por escola, biênio 2027–2028"],
    ["Edital 003/2026", "2026-06-01", "Seleção de delegados para o congresso estadual"],
  ],
  informativos: [
    ["Informativo nº 22", "2026-11-28", "Novo piso nacional e impacto na tabela municipal"],
    ["Informativo nº 21", "2026-10-30", "Plano de carreira: o que muda"],
    ["Informativo nº 20", "2026-09-12", "Calendário de lutas do segundo semestre"],
  ],
  oficios: [
    ["Ofício 031/2026", "2026-11-21", "Solicita reunião com a Secretaria de Educação"],
    ["Ofício 030/2026", "2026-11-03", "Solicita calendário de pagamento do terço de férias"],
  ],
  "prestacao-de-contas": [
    ["Prestação de contas 2025", "2026-03-20", "Receitas e despesas do exercício de 2025"],
    ["Prestação de contas 2024", "2025-03-18", "Receitas e despesas do exercício de 2024"],
  ],
  balancetes: [
    ["Balancete 3º trimestre 2026", "2026-10-15", "Julho a setembro de 2026"],
    ["Balancete 2º trimestre 2026", "2026-07-15", "Abril a junho de 2026"],
    ["Balancete 1º trimestre 2026", "2026-04-15", "Janeiro a março de 2026"],
  ],
  relatorios: [
    ["Relatório de gestão 2025", "2026-02-10", "Atividades, conquistas e metas da gestão"],
  ],
  estatuto: [["Estatuto da APLB Sindicato", "2024-09-01", "Versão consolidada"]],
  "estatuto-magisterio": [
    ["Lei municipal nº 000/2010", "2010-06-15", "Estatuto do Magistério Público de Itabela"],
  ],
  "plano-de-carreira": [
    [
      "Lei municipal nº 000/2012",
      "2012-04-10",
      "Plano de cargos, carreira e remuneração do magistério",
    ],
    ["Relatório da comissão paritária", "2026-10-30", "Propostas de atualização do plano"],
  ],
  piso: [
    ["Tabela salarial 2026", "2026-02-01", "Valores por nível e referência"],
    ["Lei federal nº 11.738/2008", "2008-07-16", "Institui o piso salarial nacional do magistério"],
  ],
  decretos: [
    ["Decreto municipal nº 000/2026", "2026-01-30", "Calendário escolar 2026"],
    ["Portaria SEMED nº 000/2026", "2026-02-05", "Lotação de professores 2026"],
  ],
};

const DIRETORIA = [
  ["Ana Paula Ribeiro", "Coordenação geral"],
  ["Carlos Menezes", "Coordenação de finanças"],
  ["Joana Batista", "Secretaria geral"],
  ["Marcos Oliveira", "Assuntos educacionais"],
  ["Luana Santos", "Comunicação"],
  ["José Ferreira", "Aposentados"],
] as const;

const ESCOLAS = [
  ["Escola Municipal Centro", "Centro", "Fernanda Alves"],
  ["Escola Municipal Vila Nova", "Vila Nova", "Rogério Lima"],
  ["Escola Municipal Rural Santa Luzia", "Zona rural", "Cláudia Rocha"],
  ["Creche Municipal Pequeno Príncipe", "Bela Vista", "Patrícia Gomes"],
  ["Escola Municipal Monte Pascoal", "São Pedro", "Eduardo Costa"],
] as const;

const FAQ = [
  [
    "Quem pode se filiar ao núcleo?",
    "Professores, coordenadores pedagógicos e demais trabalhadores da educação da rede municipal e estadual em Itabela, ativos ou aposentados.",
  ],
  [
    "Como é feito o pagamento da contribuição?",
    "A contribuição é descontada em folha, mediante autorização assinada no momento da filiação.",
  ],
  [
    "Como peço atendimento jurídico?",
    "Agende pelo telefone ou pelo formulário de contato. O atendimento é presencial na sede do núcleo.",
  ],
  [
    "Onde encontro as atas das assembleias?",
    "No menu Publicações, em Atas de assembleia. Todas as atas aprovadas ficam disponíveis em PDF.",
  ],
  [
    "Como atualizo meu cadastro?",
    "Procure a sede do núcleo com documento com foto e o último contracheque.",
  ],
] as const;

const BANNERS = [
  [
    "Assembleia geral",
    "Dia 12, a categoria decide o reajuste",
    "Sexta-feira, 12 de dezembro, às 18h, no auditório da Câmara Municipal. Venha votar.",
    "Ler a convocação",
    "/documentos/convocacoes",
    "grafite",
  ],
  [
    "Piso salarial",
    "Novo piso: veja quanto muda no seu salário",
    "O núcleo calculou o impacto do novo piso nacional em cada nível do plano de carreira.",
    "Ver a tabela",
    "/noticias/piso-2027",
    "vermelho",
  ],
  [
    "Filiação",
    "Juntos somos mais fortes. Filie-se.",
    "Assessoria jurídica, representação nas negociações e voz nas decisões da categoria.",
    "Quero me filiar",
    "/filie-se",
    "claro",
  ],
] as const;

const ATALHOS = [
  ["Filie-se", "/filie-se", "filiese"],
  ["Convocações", "/documentos/convocacoes", "convocacoes"],
  ["Transparência", "/documentos/prestacao-de-contas", "transparencia"],
  ["Legislação", "/documentos/estatuto-magisterio", "legislacao"],
  ["Dúvidas frequentes", "/duvidas", "duvidas"],
  ["Fale conosco", "/contato", "contato"],
] as const;

const PAGINAS = [
  [
    "historia",
    "História",
    "<p>O núcleo de Itabela da APLB Sindicato integra a Delegacia Costa do Descobrimento e representa os trabalhadores em educação do município.</p><h2>Origem</h2><p>A organização dos professores de Itabela começou com encontros nas escolas da sede e da zona rural, em torno da defesa do piso salarial e de condições dignas de trabalho.</p><p>Com a filiação à APLB, o núcleo passou a contar com assessoria jurídica e com a força da organização estadual nas negociações com o município.</p><h2>Atuação</h2><p>Hoje o núcleo acompanha a aplicação do plano de carreira, negocia reajustes com a prefeitura, presta atendimento aos filiados e promove formação política e pedagógica.</p>",
  ],
  [
    "privacidade",
    "Política de privacidade",
    "<p>Os dados enviados pelos formulários deste site são usados apenas para responder ao contato ou dar andamento ao pedido de filiação, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p><p>O titular pode pedir a correção ou a exclusão dos seus dados a qualquer momento pelo formulário de contato.</p>",
  ],
] as const;

const CONFIG = {
  nome_nucleo: "Núcleo Itabela",
  endereco: "Rua Exemplo, 100, Centro, Itabela (BA)",
  cep: "45848-000",
  telefone: "(73) 0000-0000",
  horario: "Seg. a sex., 8h às 12h e 14h às 17h",
  email: "contato@aplbitabela.com.br",
  email_aviso: "",
  whatsapp: "",
  instagram: "",
  facebook: "",
  links_uteis: [
    { rotulo: "APLB Sindicato (estadual)", url: "https://aplbsindicato.org.br" },
    { rotulo: "Prefeitura de Itabela", url: "https://www.itabela.ba.gov.br" },
  ],
  texto_rodape: "",
};

/** Carga inicial. Não faz nada se o banco já tem conteúdo (seguro para rodar de novo). */
export async function semear(
  db: D1Database,
  relogio: Relogio = new RelogioSistema(),
): Promise<void> {
  const existente = await db.prepare("SELECT COUNT(*) AS n FROM menu").first<{ n: number }>();
  if ((existente?.n ?? 0) > 0) return;

  const repo = (nome: NomeRecurso) => new D1Repositorio(db, RECURSOS[nome], relogio);
  const dia = (d: string, hora = "09:00:00.000") => `${d}T${hora}Z`;

  for (const [slug, categoria, data, titulo, resumo, paragrafos] of NOTICIAS) {
    await repo("noticias").criar({
      slug,
      titulo,
      resumo,
      categoria,
      corpo: paragrafos.map((p) => `<p>${p}</p>`).join(""),
      capa_midia_id: null,
      destaque: false,
      status: "publicado",
      publicar_em: dia(data),
      autor_id: null,
    });
  }
  for (const [data, hora, titulo, local] of EVENTOS) {
    await repo("eventos").criar({ titulo, data, hora, local, descricao: "", status: "publicado" });
  }

  const idPorSlug = new Map<string, number>();
  for (const [grupo, nome, slug] of CATEGORIAS) {
    const c = await repo("doc_categorias").criar({ grupo, nome, slug });
    idPorSlug.set(slug, c.id);
  }
  for (const [slug, docs] of Object.entries(DOCUMENTOS)) {
    for (const [numero, data, descricao] of docs) {
      await repo("documentos").criar({
        categoria_id: idPorSlug.get(slug),
        numero,
        data,
        descricao,
        midia_id: null,
        status: "publicado",
      });
    }
  }

  for (const [nome, cargo] of DIRETORIA)
    await repo("diretoria").criar({ nome, cargo, foto_midia_id: null });
  for (const [escola, bairro, representante] of ESCOLAS)
    await repo("escolas").criar({ escola, bairro, representante });
  for (const [pergunta, resposta] of FAQ) await repo("faq").criar({ pergunta, resposta });
  for (const [etiqueta, titulo, texto, botao_texto, botao_link, estilo] of BANNERS) {
    await repo("banners").criar({
      etiqueta,
      titulo,
      texto,
      botao_texto,
      botao_link,
      estilo,
      ativo: true,
    });
  }
  for (const [rotulo, link, icone] of ATALHOS) await repo("atalhos").criar({ rotulo, link, icone });
  for (const [slug, titulo, corpo] of PAGINAS) await repo("paginas").criar({ slug, titulo, corpo });

  // Menu: grupos e seus subitens. Os endereços acompanham as rotas do site.
  const menu = repo("menu");
  const grupo = async (rotulo: string, itens: Array<[string, string]>) => {
    const pai = await menu.criar({ rotulo, link: "", pai_id: null });
    for (const [r, l] of itens) await menu.criar({ rotulo: r, link: l, pai_id: pai.id });
  };
  const doGrupo = (g: Grupo): Array<[string, string]> =>
    CATEGORIAS.filter(([x]) => x === g).map(([, nome, slug]) => [nome, `/documentos/${slug}`]);
  await menu.criar({ rotulo: "Início", link: "/", pai_id: null });
  await grupo("Institucional", [
    ["História", "/institucional/historia"],
    ["Diretoria", "/diretoria"],
    ["Estrutura e representantes por escola", "/estrutura"],
  ]);
  await grupo("Publicações", doGrupo("Publicações"));
  await grupo("Transparência", doGrupo("Transparência"));
  await grupo("Legislação", doGrupo("Legislação"));
  await grupo("Mídia", [
    ["Notícias", "/noticias"],
    ["Agenda de eventos", "/agenda"],
    ["Galeria de fotos", "/galeria"],
  ]);
  await menu.criar({ rotulo: "Filie-se", link: "/filie-se", pai_id: null });
  await menu.criar({ rotulo: "Contato", link: "/contato", pai_id: null });

  await db
    .prepare("INSERT INTO config (chave, valor, atualizado_em) VALUES ('site', ?, ?)")
    .bind(JSON.stringify(CONFIG), relogio.agora().toISOString())
    .run();
}
