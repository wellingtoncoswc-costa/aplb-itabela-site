import { ativos, porOrdem } from "../dados";
import { ed, moldura, type Ctx } from "../layout";
import { html, type HtmlSeguro } from "../html";

function turnstile(ctx: Ctx): HtmlSeguro {
  if (ctx.modo !== "publico" || !ctx.turnstileSiteKey) return html``;
  return html`<div class="full">
      <div class="cf-turnstile" data-sitekey="${ctx.turnstileSiteKey}" data-language="pt-br"></div>
    </div>
    <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>`;
}

function formulario(ctx: Ctx, tipo: "contato" | "filiacao"): HtmlSeguro {
  const filiacao = tipo === "filiacao";
  const escolas = porOrdem(ativos(ctx.d.escolas));
  return html`<form class="form" data-form="${tipo}" method="post" action="javascript:void(0)">
    <label class="full"
      >Nome completo<input name="nome" required autocomplete="name" maxlength="120"
    /></label>
    <label
      >E-mail<input name="email" type="email" required autocomplete="email" maxlength="160"
    /></label>
    <label
      >Telefone ou WhatsApp<input
        name="telefone"
        type="tel"
        required
        autocomplete="tel"
        maxlength="30"
    /></label>
    ${
      filiacao
        ? html`<label
              >Escola onde trabalha<select name="escola" required>
                <option value="">Selecione</option>
                ${escolas.map((e) => html`<option>${e.escola}</option>`)}
                <option>Outra</option>
              </select></label
            >
            <label
              >Situação<select name="situacao" required>
                <option value="">Selecione</option>
                <option>Ativo</option>
                <option>Aposentado</option>
              </select></label
            >`
        : html`<label class="full"
              >Assunto<select name="assunto" required>
                <option value="">Selecione</option>
                <option>Atendimento jurídico</option>
                <option>Dúvida sobre filiação</option>
                <option>Denúncia ou reclamação</option>
                <option>Outro assunto</option>
              </select></label
            >
            <label class="full"
              >Mensagem<textarea name="mensagem" required maxlength="3000"></textarea>
            </label>`
    }
    <label class="full" style="flex-direction:row;align-items:flex-start;font-weight:400;gap:10px"
      ><input type="checkbox" name="consentimento" required style="margin-top:4px" />Concordo com o
      uso dos meus dados para este atendimento, conforme a
      <a href="/privacidade">política de privacidade</a>.</label
    >
    ${turnstile(ctx)}
    <div class="full">
      <button class="btn">${filiacao ? "Enviar pedido de filiação" : "Enviar mensagem"}</button>
    </div>
  </form>`;
}

export function filieSe(ctx: Ctx): HtmlSeguro {
  const corpo = html`<div class="prose">
      <p>
        A filiação é aberta a todos os trabalhadores em educação de Itabela. Preencha o formulário e
        a secretaria do núcleo entra em contato para concluir o cadastro.
      </p>
    </div>
    <div class="benefits">
      <div><b>Assessoria jurídica</b>Atendimento em questões trabalhistas e funcionais.</div>
      <div><b>Representação</b>O sindicato negocia reajustes e direitos em nome da categoria.</div>
      <div><b>Voz nas decisões</b>Participe das assembleias e eleja seus representantes.</div>
    </div>
    ${formulario(ctx, "filiacao")}`;
  return moldura(ctx, "Filie-se", [["Filie-se"]], corpo);
}

export function contato(ctx: Ctx): HtmlSeguro {
  const c = ctx.d.config;
  const corpo = html`<div class="layout"><aside class="side"><h2>Sede do núcleo</h2><p${ed(ctx, "config", 1, "endereco")}>${c.endereco}</p><p><span${ed(ctx, "config", 1, "telefone")}>${c.telefone}</span><br><span${ed(ctx, "config", 1, "email")}>${c.email}</span></p><p${ed(ctx, "config", 1, "horario")}>${c.horario}</p></aside><div>${formulario(ctx, "contato")}</div></div>`;
  return moldura(ctx, "Contato", [["Contato"]], corpo);
}
