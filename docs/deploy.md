# Deploy na Cloudflare

Quem faz: a pessoa de TI com acesso à conta Cloudflare do núcleo. Tempo: cerca de 1 hora, fora a espera do DNS. Tudo roda em um único Worker ([ADR 0001](adr/0001-worker-unico.md)).

## Checklist

- [ ] 1. Conta Cloudflare e `npx wrangler login`
- [ ] 2. Domínio `aplbitabela.com.br` na Cloudflare
- [ ] 3. Banco D1 criado e `database_id` colocado em `wrangler.toml`
- [ ] 4. Bucket R2 criado (**privado**)
- [ ] 5. Migrações aplicadas no banco remoto
- [ ] 6. Segredos e variáveis (Turnstile, Resend, `AMBIENTE=producao`)
- [ ] 7. `npm run deploy`
- [ ] 8. Primeira pessoa administradora criada
- [ ] 9. Domínio ligado ao Worker
- [ ] 10. Testes de aceitação (abaixo)

## 1–2. Conta e domínio

1. `npx wrangler login` (abre o navegador).
2. No painel da Cloudflare: **Adicionar site** → `aplbitabela.com.br`. No Registro.br, troque os servidores DNS pelos dois que a Cloudflare indicar. A propagação leva de minutos a horas.

## 3. Banco D1

```bash
npx wrangler d1 create aplb-itabela
```

Copie o `database_id` impresso para `wrangler.toml` (campo `database_id`).

## 4. Bucket R2

```bash
npx wrangler r2 bucket create aplb-itabela-midia
```

Não ative acesso público nem domínio personalizado no bucket: ele guarda também os backups com dados pessoais. Os arquivos públicos saem pelo Worker (`/midia/…`).

## 5. Migrações

```bash
npm run db:migrar:remoto
```

## 6. Segredos e variáveis

| Nome                 | Onde                                                         | Para quê                                                                              |
| -------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| `AMBIENTE`           | `[vars]` em `wrangler.toml`: troque `"dev"` por `"producao"` | Em produção o formulário **exige** Turnstile configurado (sem isso, recusa os envios) |
| `TURNSTILE_SITE_KEY` | `[vars]`                                                     | Chave pública do widget anti-robô                                                     |
| `TURNSTILE_SECRET`   | `npx wrangler secret put TURNSTILE_SECRET`                   | Chave secreta do Turnstile                                                            |
| `RESEND_API_KEY`     | `npx wrangler secret put RESEND_API_KEY`                     | Envio dos avisos por e-mail                                                           |

- **Turnstile:** painel Cloudflare → Turnstile → adicionar site `aplbitabela.com.br` (modo gerenciado). Copie as duas chaves.
- **Resend:** crie a conta, **verifique o domínio** `aplbitabela.com.br` (registros SPF e DKIM no DNS) e crie a chave de API. Os avisos saem de `APLB Itabela <aviso@aplbitabela.com.br>` e chegam ao e-mail definido em **Configurações → E-mail que recebe os avisos**. Sem a verificação do domínio, o Resend recusa o envio e as mensagens ficam só no painel.

## 7. Publicar

```bash
npm run deploy      # lint não roda aqui: rode antes npm run lint && npm run typecheck && npm test
```

Teste a configuração sem publicar: `npm run build && npx wrangler deploy --dry-run`.

## 8. Primeira administradora

```bash
npm run criar-admin -- --email pessoa@exemplo.com --nome "Nome Sobrenome" --remoto
```

Mostra uma senha provisória **uma única vez**. Entre em `/painel/` e crie a senha definitiva em **Usuários** (mín. 10 caracteres, veja [segurança](seguranca.md#senhas)). Depois, em **Configurações**, preencha os dados do núcleo e use **Carregar conteúdo de exemplo** se quiser começar com o texto do protótipo.

## 9. Domínio

Em `wrangler.toml`, descomente o bloco `[[routes]]` de `aplbitabela.com.br` e `www.aplbitabela.com.br` e rode `npm run deploy` de novo. O `www` redireciona (301) para o endereço sem `www`. Antes disso o site responde em `aplb-itabela.<conta>.workers.dev`.

## 10. Testes de aceitação

- [ ] Início abre e as fotos carregam.
- [ ] `/painel/entrar` aceita a administradora; senha errada mostra mensagem em português.
- [ ] Publicar uma notícia de teste com foto: aparece em `/` e `/noticias`. Mover para a lixeira: some do site.
- [ ] O formulário **Contato** mostra o widget Turnstile, envia, aparece em **Mensagens** e chega o e-mail de aviso.
- [ ] A **prévia** do painel mostra o site (se ficar em branco, abra o console do navegador: erro de CSP precisa ser corrigido em `worker/src/http/seguranca.ts`).
- [ ] Cabeçalhos: `curl -sI https://aplbitabela.com.br | grep -i -E "content-security|strict-transport"`.
- [ ] `https://aplbitabela.com.br/midia/backups/qualquer.json` responde 404.
- [ ] O workflow **seguranca** do GitHub (gitleaks, `npm audit`, CodeQL) está verde.

## Backup e restauração

- **Automático:** toda segunda-feira, 07:00 UTC, o Worker grava `backups/AAAA-MM-DD.json` no R2 e guarda as 12 últimas (inclui hashes de senha e dados pessoais: bucket privado).
- **Manual:** `npx wrangler r2 object get aplb-itabela-midia/backups/AAAA-MM-DD.json --remote --file backup.json`.
- **Restaurar:** o arquivo é `{geradoEm, tabelas:{nome:[linhas]}}`. Restaure por tabela com `wrangler d1 execute … --remote --file` a partir de `INSERT`s gerados do JSON, na ordem das chaves estrangeiras (`usuarios`, `midias`, `config`, …). Faça isso com cuidado e em horário calmo; as fotos já estão no R2 e não fazem parte do JSON.
- Antes de uma migração arriscada, rode o backup na hora: `npx wrangler d1 export aplb-itabela --remote --output antes-da-migracao.sql`.

## Rollback

```bash
npx wrangler deployments list
npx wrangler rollback            # volta para a versão anterior do código
```

Migrações de banco não voltam sozinhas: por isso são feitas só com adição de tabelas/colunas.

## Tarefas automáticas

`[triggers] crons` em `wrangler.toml`: `0 6 * * *` (limpeza diária: mensagens com mais de 12 meses, sessões vencidas) e `0 7 * * 1` (backup). Veja os resultados em `npx wrangler tail`.
