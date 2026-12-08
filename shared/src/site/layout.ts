import type { ItemMenu } from "../schemas/index";
import { ativos, linkSeguro, porOrdem, type OpcoesRender, type SiteData } from "./dados";
import { ESTILO_CSS, ESTILO_EXTRA_CSS, ESTILO_PREVIA_CSS, FONTES_CSS } from "./estilo";
import { html, raw, type HtmlSeguro } from "./html";

export type Ctx = OpcoesRender & {
  d: SiteData;
  path: string;
  query: URLSearchParams;
};

/** Marca o elemento como editável na prévia do painel. Fora da prévia, não escreve nada. */
export function ed(ctx: Ctx, tabela: string, id: number, campo: string): HtmlSeguro {
  return ctx.modo === "previa" ? raw(` data-edit="${tabela}:${id}:${campo}"`) : raw("");
}

/** Itens visíveis para o público; na prévia, o editor também vê os rascunhos. */
export function exibiveis<T extends { excluido_em: string | null; status: string }>(
  ctx: Ctx,
  itens: T[],
): T[] {
  return ativos(itens).filter((i) => ctx.modo === "previa" || i.status === "publicado");
}

const ICONES: Record<string, string> = {
  filiese:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  convocacoes: '<path d="M3 11l15-6v14L3 13z"/><path d="M7 13v5a2 2 0 0 0 4 0v-4"/>',
  transparencia: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  legislacao: '<path d="M12 3v18M5 7h14M7 7l-3 7a3 3 0 0 0 6 0zM17 7l-3 7a3 3 0 0 0 6 0z"/>',
  duvidas:
    '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>',
  contato: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  noticias: '<path d="M4 4h13v16H6a2 2 0 0 1-2-2zM17 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h5"/>',
  agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  documentos: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',
  galeria:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
};

export const icone = (nome: string): HtmlSeguro =>
  raw(
    `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome] ?? ICONES["contato"] ?? ""}</svg>`,
  );

/** Script único do site público. Sem manipuladores inline, para que a política de segurança possa fixar o hash. */
export const SCRIPT_SITE = `(function(){
var d=document;
function fecharMenus(){d.querySelectorAll(".menu>li.open").forEach(function(li){li.classList.remove("open");var b=li.querySelector("button");if(b)b.setAttribute("aria-expanded","false")})}
d.addEventListener("click",function(e){
  var t=e.target;
  var burger=t.closest&&t.closest(".burger");
  if(burger){var n=d.querySelector(".nav");n.classList.toggle("open");burger.setAttribute("aria-expanded",n.classList.contains("open"));return}
  var sub=t.closest&&t.closest(".menu>li>button");
  if(sub){e.stopPropagation();var li=sub.parentElement,abrir=!li.classList.contains("open");fecharMenus();li.classList.toggle("open",abrir);sub.setAttribute("aria-expanded",abrir);return}
  var dot=t.closest&&t.closest("[data-slide]");
  if(dot){mostrar(Number(dot.getAttribute("data-slide")),true);return}
  var p=t.closest&&t.closest("[data-pausar]");
  if(p){if(timer){parar();p.textContent="\\u25B6";p.setAttribute("aria-label","Retomar destaques")}else{iniciar();p.textContent="\\u275A\\u275A";p.setAttribute("aria-label","Pausar destaques")}return}
  fecharMenus();
});
d.addEventListener("keydown",function(e){if(e.key==="Escape")fecharMenus()});
d.querySelectorAll(".menu>li").forEach(function(li){
  if(!li.querySelector("button"))return;
  li.addEventListener("mouseenter",function(){if(matchMedia("(min-width:821px)").matches){fecharMenus();li.classList.add("open")}});
  li.addEventListener("mouseleave",function(){if(matchMedia("(min-width:821px)").matches)li.classList.remove("open")});
});
var idx=0,timer=null;
function mostrar(i,usuario){var s=d.querySelectorAll(".slide"),pts=d.querySelectorAll(".dot");if(!s.length)return;idx=(i+s.length)%s.length;
  s.forEach(function(x,k){x.classList.toggle("on",k===idx)});
  d.querySelector(".hero").classList.toggle("light",s[idx].classList.contains("paper"));
  pts.forEach(function(x,k){x.classList.toggle("on",k===idx)});if(usuario)parar()}
function iniciar(){parar();if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;timer=setInterval(function(){mostrar(idx+1)},6500)}
function parar(){clearInterval(timer);timer=null}
if(d.querySelectorAll(".slide").length>1)iniciar();
var f=d.getElementById("df");
if(f)f.addEventListener("input",function(){var v=f.value.toLowerCase(),n=0;
  d.querySelectorAll("#dt tr").forEach(function(tr){var ok=tr.textContent.toLowerCase().indexOf(v)>=0;tr.hidden=!ok;if(ok)n++});
  var vazio=d.getElementById("dempty");if(vazio)vazio.hidden=n>0});
d.querySelectorAll("form[data-form]").forEach(function(form){
  form.addEventListener("submit",function(e){e.preventDefault();
    var fd=new FormData(form),corpo={tipo:form.getAttribute("data-form"),consentimento:!!form.querySelector("[name=consentimento]:checked"),turnstile:fd.get("cf-turnstile-response")||""};
    ["nome","email","telefone","escola","situacao","assunto","mensagem"].forEach(function(k){if(fd.get(k)!==null)corpo[k]=String(fd.get(k))});
    var botao=form.querySelector("button");botao.disabled=true;
    var aviso=form.querySelector(".erro-form");if(aviso)aviso.remove();
    fetch("/api/publico/mensagens",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(corpo)})
      .then(function(r){return r.json().catch(function(){return{}}).then(function(j){return{ok:r.ok,j:j}})})
      .then(function(r){if(r.ok){form.outerHTML='<div class="ok" role="status"><b>'+(corpo.tipo==="filiacao"?"Pedido de filiação enviado.":"Mensagem enviada.")+'</b><br>Respondemos em até 2 dias úteis pelo e-mail ou telefone informado.</div>'}
        else{botao.disabled=false;var m=document.createElement("p");m.className="erro-form";m.setAttribute("role","alert");m.textContent=r.j.erro||"Não foi possível enviar agora. Tente de novo em instantes.";form.appendChild(m)}})
      .catch(function(){botao.disabled=false;var m=document.createElement("p");m.className="erro-form";m.setAttribute("role","alert");m.textContent="Sem conexão. Confira a internet e tente de novo.";form.appendChild(m)});
  });
});
})();`;

function menuHtml(ctx: Ctx): HtmlSeguro {
  const todos = ativos(ctx.d.menu);
  const raiz = porOrdem(todos.filter((m) => m.pai_id === null));
  const filhos = (m: ItemMenu) => porOrdem(todos.filter((f) => f.pai_id === m.id));
  const ativoSe = (link: string) =>
    link !== "" && (link === ctx.path || (link !== "/" && ctx.path.startsWith(link + "/")));
  return html`${raiz.map((m) => {
    const sub = filhos(m);
    if (sub.length === 0) {
      return html`<li>
        <a
          href="${linkSeguro(m.link)}"
          ${ed(ctx, "menu", m.id, "rotulo")}
          class="${ativoSe(m.link) ? "active" : ""}"
          >${m.rotulo}</a
        >
      </li>`;
    }
    const ativo = sub.some((s) => ativoSe(s.link));
    return html`<li>
      <button
        aria-expanded="false"
        aria-haspopup="true"
        class="${ativo ? "active" : ""}"
        ${ed(ctx, "menu", m.id, "rotulo")}
      >
        ${m.rotulo}
      </button>
      <ul class="sub">
        ${sub.map(
          (s) =>
            html`<li>
              <a href="${linkSeguro(s.link)}" ${ed(ctx, "menu", s.id, "rotulo")}>${s.rotulo}</a>
            </li>`,
        )}
      </ul>
    </li>`;
  })}`;
}

export function documentoHtml(ctx: Ctx, titulo: string | null, principal: HtmlSeguro): string {
  const c = ctx.d.config;
  const nome = "APLB Sindicato, Núcleo Itabela";
  const previa = ctx.modo === "previa";
  const wa = c.whatsapp.replace(/\D/g, "");
  return html`<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${titulo ? `${titulo} | ${nome}` : nome}</title>
<meta name="description" content="Site do núcleo de Itabela da APLB Sindicato: notícias, agenda, documentos e atendimento aos trabalhadores em educação.">
${previa ? raw('<base target="_blank">') : ""}<style>${raw(FONTES_CSS + "\n" + ESTILO_CSS + ESTILO_EXTRA_CSS + (previa ? ESTILO_PREVIA_CSS : ""))}</style>
</head>
<body>
<a href="#main" class="sr">Pular para o conteúdo</a>
<div class="util">
  <div class="wrap">
    <div class="util-info">
      <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg><span${ed(ctx, "config", 1, "endereco")}>${c.endereco}</span></span>
      <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg><span${ed(ctx, "config", 1, "telefone")}>${c.telefone}</span></span>
      <span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span${ed(ctx, "config", 1, "horario")}>${c.horario}</span></span>
    </div>
    <form class="search" role="search" action="/busca" method="get">
      <label class="sr" for="q">Pesquisar no site</label>
      <input id="q" name="q" placeholder="Pesquisar notícias e documentos">
      <button>Buscar</button>
    </form>
  </div>
</div>
<header class="head">
  <div class="wrap">
    <a class="brand" href="/" aria-label="APLB Sindicato, Núcleo Itabela, página inicial">
      <img src="/assets/logo-aplb.png" alt="APLB Sindicato, Delegacia Costa do Descobrimento" width="167" height="74">
      <span class="brand-nucleo"${ed(ctx, "config", 1, "nome_nucleo")}>${c.nome_nucleo}</span>
    </a>
    <a class="btn" href="/filie-se">Filie-se ao sindicato</a>
  </div>
</header>
<nav class="nav" aria-label="Menu principal">
  <div class="wrap">
    <button class="burger" aria-expanded="false">☰ Menu</button>
    <ul class="menu" id="menu">${menuHtml(ctx)}</ul>
  </div>
</nav>
<main id="main">${principal}</main>
<footer>
  <div class="wrap">
    <span${ed(ctx, "config", 1, "texto_rodape")}>${c.texto_rodape || `© ${ctx.agora.getUTCFullYear()} APLB Sindicato, Núcleo Itabela. Todos os direitos reservados.`}</span>
    <span><a href="/mapa-do-site">Mapa do site</a> &nbsp;|&nbsp; <a href="/privacidade">Privacidade</a></span>
  </div>
</footer>
${
  wa
    ? html`<a class="wa" href="${`https://wa.me/${wa}`}" aria-label="Fale pelo WhatsApp"
        ><svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"
          /></svg
      ></a>`
    : ""
}
${previa ? "" : raw(`<script>${SCRIPT_SITE}</script>`)}
</body>
</html>`.valor;
}

/** Moldura das páginas internas: faixa de título, trilha de navegação e, opcionalmente, menu lateral. */
export function moldura(
  ctx: Ctx,
  titulo: string,
  trilha: Array<[string, string?]>,
  corpo: HtmlSeguro,
  lateral?: HtmlSeguro,
): HtmlSeguro {
  return html`<div class="page-head">
      <div class="wrap">
        <div class="crumbs">
          <a href="/">Início</a> ›
          ${trilha.map(
            ([rotulo, link], i) =>
              html`${i > 0 ? " › " : ""}${link ? html`<a href="${link}">${rotulo}</a>` : rotulo}`,
          )}
        </div>
        <h1>${titulo}</h1>
      </div>
    </div>
    <div class="wrap content">
      ${
        lateral
          ? html`<div class="layout">
              <aside class="side">${lateral}</aside>
              <div>${corpo}</div>
            </div>`
          : corpo
      }
    </div>`;
}

/** Menu lateral com os irmãos do item de menu atual, quando a página pertence a um grupo. */
export function lateralDoGrupo(ctx: Ctx): HtmlSeguro | undefined {
  const todos = ativos(ctx.d.menu);
  const atual = todos.find((m) => m.link === ctx.path && m.pai_id !== null);
  if (!atual) return undefined;
  const pai = todos.find((m) => m.id === atual.pai_id);
  if (!pai) return undefined;
  const irmaos = porOrdem(todos.filter((m) => m.pai_id === pai.id));
  return html`<h2>${pai.rotulo}</h2>
    <ul>
      ${irmaos.map(
        (i) =>
          html`<li>
            <a class="${i.id === atual.id ? "on" : ""}" href="${linkSeguro(i.link)}">${i.rotulo}</a>
          </li>`,
      )}
    </ul>`;
}
