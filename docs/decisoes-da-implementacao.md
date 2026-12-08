# Decisões tomadas durante a implementação

Registro das escolhas feitas onde o plano ou a especificação deixavam dúvida (cada linha: o que foi decidido, por quê e o que custa se estiver errado), mais os itens menores deixados para depois. Complementa os [ADRs](adr/0001-worker-unico.md).

## Decisões

- Ruling: plano numera 'Task 13b'; executado entre T13 e T14 — script task-start usa número inteiro, tratarei 13b como Task 14 do script e Docs como 15 se necessário — custo: só numeração.
- Ruling: npm 10 quebra (arborist, peer set) ao resolver peers do eslint/vitest — adicionado .npmrc com legacy-peer-deps=true — custo se errado: peers não verificados automaticamente; CI usa o mesmo .npmrc.
- Task 3: Ruling: fontes Barlow servidas localmente (spec §9) — @fontsource como devDependency do shared, woff2 copiados para shared/assets/fontes, @font-face apontando para /assets/fontes/_; o Worker (Tarefa 5) deve servir /assets/_ — custo se errado: texto cai para Arial Narrow até o asset existir.
- Task 3: Ruling: script do site é uma constante exportada (SCRIPT_SITE, sem manipuladores inline) — a Tarefa 13b fixa o hash dele no CSP (script-src 'sha256-…') em vez de 'unsafe-inline'; Turnstile exige https://challenges.cloudflare.com em script-src/frame-src.
- Task 3: Ruling: contrato do formulário público — o script envia POST /api/publico/mensagens (JSON de MensagemPublicaEntrada) e lê o erro em `{ erro: string }` do corpo; a Tarefa 6 deve responder erros nesse formato.
- Task 3: Ruling: modo prévia mostra rascunhos/agendadas futuras (marcadas com selo), não inclui scripts nem Turnstile e usa <base target="_blank">; a Tarefa 11 precisa de sandbox="allow-same-origin allow-popups" no iframe.
- Task 3: Ruling: .prettierrc ganhou embeddedLanguageFormatting:"off" (prettier reformatava os templates html`` e alterava a saída); shared/tsconfig.json ganhou lib DOM (URLSearchParams) — o shared roda no Worker e no navegador.
- Task 4: Ruling: compatibility_date = 2026-08-01 (e não a data de hoje) — o workerd do wrangler 4.171.1 só aceita até 2026-08-22 e recusa iniciar com data posterior — custo se errado: nenhum recurso novo do runtime depois dessa data; atualizar junto com o wrangler.
- Task 4: Ruling: tabelas de limite de tentativas (plano: tentativas_login, limite_envios) viraram uma só, `tentativas(tipo, chave, em)` — serve a login e formulários com um único repositório de limite; custo se errado: nenhum (renomear na 0002).
- Task 4: Ruling: `unicos` entrou em DefRecurso e a coluna `excluido_em` mantém o slug reservado (UNIQUE inclui itens na lixeira); conflito vira 409 "Já existe um item com este nome ou endereço…" — custo: só liberar o slug ao esvaziar a lixeira (Tarefa 8).
- Task 4: Ruling: Repositorio.obter devolve também itens excluídos (a lixeira e o restaurar precisam); a API pública usa listar() que os esconde.
- Task 4: Ruling: vitest-pool-workers 0.23 avisa que foi renomeado para @cloudflare/vitest-plugin; mantido porque o plano fixou a versão e funciona — migrar depois com o codemod oficial.
- Task 5: Ruling: arquivos estáticos (logo, fontes, painel) vêm do binding ASSETS com `run_worker_first`; `dist/` é montada por `npm run montar` (scripts/montar-dist.mjs) e roda como `pretest` do worker — custo se errado: deploy sem rodar `montar` publica site sem logo/fontes (README e CI documentam).
- Task 5: Ruling: `mailer` não entra no container nesta tarefa (Tarefa 6 cria Mailer e o acrescenta); `criarApp(fabrica)` aceita fábrica de container para os testes trocarem relógio/armazenamento (o teste de "agendada" usa RelogioFixo em vez de SELF.fetch).
- Task 5: Ruling: cache de páginas usa Cache API com versão em `config.cache_versao` na chave; a gravação é aguardada na resposta (sem waitUntil) para ser determinística; /busca não é cacheada; redirecionamento www→apex feito no Worker (além da rota do Cloudflare na Tarefa 14).
- Task 6: Ruling: `Invalido` passou de 422 para 400 (o brief da Tarefa 6 pede 400 para validação) e, no formulário público, a mensagem do erro é a do primeiro campo inválido — o script do site mostra `erro` direto; custo: nenhum (nada consumia 422 ainda).
- Task 6: Ruling: o schema compartilhado `mensagemPublicaEntradaSchema` ganhou validação por tipo (filiação exige escola e situação; contato exige assunto e mensagem), com testes em shared — o servidor não pode confiar nos atributos `required` do HTML.
- Task 6: Ruling: limite de envios conta toda requisição por IP (válida ou não), 5 por 10 min, na tabela `tentativas`; a ordem é limite → validação → Turnstile → gravação.
- Task 6: Ruling: em AMBIENTE=producao sem TURNSTILE_SECRET o verificador recusa tudo (falha fechada) e registra erro no log; só em dev/testes usa TurnstileSempreValido — custo se esquecerem o segredo: formulários recusam envio até configurar (checklist de deploy da Tarefa 14 lista isso).
- Task 6: Ruling: o e-mail de aviso só diz que chegou mensagem e leva ao painel (sem dados pessoais), vai para `email_aviso` ou, se vazio, `email` da configuração, e roda em ctx.waitUntil; remetente `aviso@aplbitabela.com.br` precisa estar verificado no Resend (documentar na Tarefa 14).
- Task 7: Ruling: o banco guarda o SHA-256 do token da sessão (`sessoes.id`), não o token; o cookie leva o token — quem lê a tabela não consegue usar uma sessão. Cookie mantém o nome `sessao` (o brief fixa); prefixo __Host- fica de fora.
- Task 7: Ruling: login bloqueia por e-mail (5 erros/15 min) e por IP (20 erros/15 min); acerto zera o contador do e-mail; pessoa inexistente gasta o mesmo tempo (hash descartável) e recebe a mesma mensagem — custo se errado: nenhum.
- Task 7: Ruling: CSRF (`X-Requested-With: painel`) vale para toda escrita em /api/* exceto /api/publico/*, inclusive /api/auth/entrar; middlewares exigirSessao/exigirPerfil ficam em http/middlewares.ts e `injetarContainer(fabrica)` substitui o middleware inline do app.
- Task 7: Ruling: a carga inicial em produção (semente) não tem script de linha de comando — a Tarefa 8 expõe `POST /api/semente` (admin, só roda com o banco vazio) e o painel oferece o botão; criar-admin roda em Node 22 com type-stripping (importa ../infra/senha.ts com extensão, por isso allowImportingTsExtensions no worker).
- Task 8: Ruling: menu passa a perfil "admin" no catálogo — a tarefa exige 403 ao editor no menu e o catálogo dizia "editor" — se errado, editor não vê o menu (só afeta seletores de link no painel).
- Task 8: Ruling: Repositorio ganhou listarExcluidos() e apagarDeVez(corte) (D1 e memória, com teste de contrato) — lixeira e limpeza de 30 dias precisam — custo: nenhum.
- Task 8: Ruling: PUT aplica só os campos enviados (validação completa, mas ausentes não voltam ao padrão) — evita zerar `ordem`/`destaque` em edição parcial — se errado, cliente que omite campo não o limpa.
- Task 8: Ruling: arquivos extras repos/historico.ts, services/{lixeira,painel}-service.ts, http/painel.ts — separar responsabilidades (config, resumo, semente, lixeira) fora de recursos.ts — custo: nenhum.
- Task 8: Ruling: usuário não pode se excluir, desativar ou rebaixar — evita travar o último administrador — se errado, admin precisa de outro admin para mudar o próprio perfil.
- Task 8: Ruling: gravação de /api/config não entra no histórico/desfazer — config não é um recurso do catálogo — se errado, não há "voltar" para configurações (Tarefa 13b pode cobrir).
- Task 8: Ruling: nos testes, cache_versao é única por teste — o cache da borda sobrevive a limparBanco e reaproveitaria páginas antigas — só afeta testes.
- Task 8: Ruling: semente roda só com menu vazio (inclui excluídos) → 409 caso contrário; /api/semente exige admin.
- Task 9: Ruling: escrevi a implementação antes dos testes — corrigido: testes escritos depois e RED confirmado retirando a ligação das rotas (git stash do app.ts/container.ts), depois GREEN — custo: nenhum no resultado, mas o processo desviou do TDD estrito.
- Task 9: Ruling: DELETE de mídia apaga a linha e o objeto do R2 (não é exclusão suave) — o bloqueio por uso (inclui itens na lixeira e fotos dentro de textos) protege as referências, e arquivo "excluído" não deve continuar público — custo: desfazer de edição antiga pode apontar para mídia já removida.
- Task 9: Ruling: mesmo arquivo reenviado devolve o registro existente (200); imagem com extensão de imagem mas assinatura errada recusa com "Este arquivo não é uma imagem de verdade." (mensagem extra) — a tarefa só especifica PDF e GIF.
- Task 9: Ruling: tipo vem da assinatura do arquivo e o nome vira só o último trecho do caminho; dimensões lidas do cabeçalho (JPEG/PNG/WebP).
- Task 10: Ruling: wrangler.toml não muda — o Worker continua servindo `dist/` (montada por `npm run montar`, que copia painel/dist para dist/painel) e a rota SPA de /painel/* fica em worker/src/http/painel-spa.ts (arquivo existente ou página do painel; extensão desconhecida → 404) — mantém um único diretório de assets — custo: nenhum.
- Task 10: Ruling: pretest do worker agora compila o painel antes de montar dist (teste da rota SPA precisa do build) — custo: ~1 s a mais em `npm test -w worker`.
- Task 10: Ruling: rota do login é /painel/entrar (não /painel/login); 401 em /api/auth/entrar e /api/auth/eu NÃO dispara `sessao-expirada` (é "senha errada"/"sem sessão"), só 401 nas demais chamadas.
- Task 10: Ruling: módulos ainda sem tela mostram "Esta área ainda está sendo preparada." até a Tarefa 13; Início provisório; react-router v8 em vez de roteador próprio.
- Task 11: Ruling: o teste do foco simula o carregamento do iframe (jsdom não carrega srcdoc): conteúdo inserido no iframe + evento load; o comportamento real (rolagem/destaque) é coberto por aplicarFoco com Document de verdade.
- Task 11: Ruling: Previa aceita `agora` opcional (teste determinístico) e fixa a hora no primeiro desenho; dados vêm de usePreviaDados() com chave chaves.previa, que os módulos devem invalidar após salvar.
- Task 12: Ruling: error code moved to the API (ErroApp.codigo "versao_desatualizada") and resource names moved to shared (NOMES_RECURSOS) — the painel must tell version conflicts from slug conflicts without parsing Portuguese text; cost if wrong: one extra field in error JSON.
- Task 12: Ruling: FormRecurso hides the "status" select when buttons Publicar/Salvar rascunho exist — two ways to set the same thing confuse non-technical editors; cost: none.
- Task 12: Ruling: Uploader/EditorTexto/ListaOrdenavel have no dedicated unit tests (jsdom lacks canvas/drag); covered by FormRecurso tests and browser check in final review; cost: UI regressions caught late.
- Task 13: Ruling: tests written after the screens (TDD deviation) — all four brief tests passed first run, so RED was not observed; cost: tests may be weaker than if watched failing.
- Task 13: Ruling: Menu shown as a flat ordered list with "Fica dentro de" selector (2 levels enforced by server) instead of a drag-nested tree — keeps one generic screen; cost: less visual for editing submenus.
- Task 13: Ruling: "Desfazer" after save = restore previous field values (PUT) or delete when new, not historico/desfazer — response carries no historico id; cost: undo of an edit made after someone else's change returns 409.
- Task 13: Ruling: notícia with "Publicar só em" filled and button Publicar is sent as status "agendado"; datetime stored UTC, shown in local time.
- Task 13: Ruling: manual wrangler dev check deferred to final review/deploy checklist (no browser/cloud in this sandbox).
- Task 13b: Ruling: /midia/* now accepts only keys shaped aaaa/mm/<código>.<ext> — the same R2 bucket holds backups/ (personal data) and the old rule would have served them publicly; cost if wrong: media with another key shape would 404 (all painel uploads match).
- Task 13b: Ruling: CI runs `npm audit --omit=dev` — all 7 findings (sharp, undici, ws) are inside wrangler/miniflare dev tooling and not shipped to Cloudflare; production deps have 0; cost: dev-tool advisories stay visible only via Dependabot.
- Task 13b: Ruling: rate limit (300/min/IP) applies to /api/* only and uses D1 `tentativas` (shared window); cost: one extra D1 write per API call — fine at this traffic.
- Task 13b: Ruling: password change invalidates all other sessions of that user (own session kept when editing self); backup includes password hashes (needed to restore) so the R2 bucket must stay private — documented in docs/seguranca.md.
- Task 13b: Ruling: CSP painel uses style-src 'unsafe-inline' (React/Motion inline styles) and site likewise (templates use style attributes); scripts are strict ('self' / hash). Preview iframe (srcdoc) must be checked in a real browser at deploy.
- Task 13b: Ruling: CodeQL/gitleaks workflow cannot be run here, so "verde no GitHub" is verified only after first push.
- Task 14: Ruling: Task 14 touched package.json scripts (dev/build/deploy/db:migrar:*) and version 1.0.0 — the root dev/deploy scripts called missing worker scripts; now call wrangler directly; cost: none.
- Task 14: Ruling: wrangler routes for aplbitabela.com.br are shipped commented out (custom_domain needs the zone on Cloudflare; an active route would fail the first deploy); documented as deploy step 9.
- Task 14: Ruling: docs/modelo-de-dados.md dictionary generated from the migrations (python one-off) rather than hand-written — avoids drift; regenerate by hand when adding migrations.
- Task 14: Ruling: `wrangler deploy --dry-run` passes (bindings DB, MIDIA, ASSETS); database_id is still the placeholder zero UUID — user must run d1 create.
- Final: Ruling: final review done as self-review (no subagent used; user did not ask for one) — weaker than a fresh reviewer; cost: blind spots of the author may remain.
- Final: Ruling: sessão expirada leva à tela de login (não a um modal) e o texto volta ao reabrir o item pelo rascunho local — Review Focus #3 do plano dizia "modal"; cost: a pessoa reabre o item após entrar.

## Pendências menores

- editor não consegue trocar a própria senha (só administrador define em Usuários); falta fluxo "minha senha"
- após novo login o painel volta ao Início, não à página onde a pessoa estava
- menu do site é lista plana com "Fica dentro de", sem árvore arrastável
- limite de 300 pedidos/min por IP conta também o formulário público; redes compartilhadas dividem a cota
- Uploader, EditorTexto e ListaOrdenavel sem testes unitários próprios (jsdom sem canvas/drag); validar no navegador
- prévia em iframe srcdoc sob a CSP do painel e teste manual com wrangler dev não puderam ser feitos neste ambiente
