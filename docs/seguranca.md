# Segurança

Resumo do que existe, onde está no código e o que **não** está coberto.

## Autenticação e sessões

- Login só por **e-mail e senha**. Sem cadastro público: quem cria usuários é o administrador.
- Senhas guardadas como hash **PBKDF2-SHA256** com sal próprio (100 mil iterações, o máximo do runtime). Quem não existe gasta o mesmo tempo (não revela e-mails pelo tempo de resposta).
- Sessão: token aleatório de 256 bits em cookie `HttpOnly; Secure; SameSite=Lax`, validade de 7 dias. O banco guarda só o **hash SHA-256** do token.
- Trocar a senha de uma pessoa encerra todas as outras sessões dela; o administrador também pode encerrar sessões em **Usuários → Encerrar sessões**. Pessoa desativada perde o acesso na próxima requisição.
- Limite de tentativas: 5 erros por e-mail ou 20 por endereço em 15 minutos → 429.

### Senhas

`worker/src/services/senha-politica.ts`: mínimo de 10 caracteres; não pode conter `aplb` nem `itabela`, a parte inicial do próprio e-mail, ser só números, sequência ou estar na lista de senhas comuns (`worker/src/seed/senhas-comuns.ts`). Não há troca periódica obrigatória (orientação atual do NIST).

## Autorização

Dois perfis: `editor` e `admin`. Menu, usuários, configurações, semente e LGPD são só de administrador, **no servidor** (o painel apenas esconde os atalhos). Um teste percorre todos os recursos conferindo 401 sem sessão e 403 com perfil errado. Ninguém pode desativar, rebaixar ou excluir o próprio acesso.

## Proteção de requisições

- **CSRF:** escritas exigem `X-Requested-With: painel` (formulários de outros sites não conseguem enviar esse cabeçalho) e o cookie é `SameSite=Lax`.
- **Limite geral:** 300 pedidos/minuto por endereço em `/api/*`.
- **Formulário público:** Turnstile, limite por endereço, tamanho máximo do corpo, validação Zod. Em produção sem Turnstile configurado, o envio é recusado.

## Cabeçalhos (`worker/src/http/seguranca.ts`)

| Cabeçalho                   | Valor                                                                                                                                                                                                       |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Content-Security-Policy`   | Site: scripts só do próprio site + **hash** do único script embutido + Turnstile; painel: `script-src 'self'`; API: `default-src 'none'`. `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'self'` |
| `Strict-Transport-Security` | 1 ano, `includeSubDomains`                                                                                                                                                                                  |
| `X-Content-Type-Options`    | `nosniff`                                                                                                                                                                                                   |
| `Referrer-Policy`           | `strict-origin-when-cross-origin`                                                                                                                                                                           |
| `Permissions-Policy`        | câmera, microfone, localização e pagamento desligados                                                                                                                                                       |
| `Cache-Control` (API)       | `no-store`                                                                                                                                                                                                  |

Limitação conhecida: `style-src` aceita `'unsafe-inline'` (templates e React usam atributos `style`). Scripts continuam estritos.

## Conteúdo e XSS

- Templates do site escapam tudo por padrão (`html\`\``); `raw()` só recebe HTML já limpo.
- HTML do editor (`corpo`, `resposta`) passa por um **sanitizador de lista permitida** (HTMLRewriter): tags e atributos permitidos, links só `http`, `https`, `mailto` e caminhos do próprio site; `script`, eventos `on*` e `javascript:` caem.
- Links de banners, atalhos e menu passam por `linkSeguro` na hora de desenhar a página: qualquer endereço que não seja `http(s)`, `mailto` ou do próprio site vira `#`.
- Um teste grava `"><img src=x onerror=alert(1)>` em cada campo de texto de cada recurso e confere que nada executável sai nas páginas do site.

## Arquivos enviados

Tipo conferido pela **assinatura** do arquivo (JPEG, PNG, WebP, PDF), não pela extensão; limites de 5 MB (foto) e 20 MB (PDF); nome do arquivo no R2 é um hash (o nome original nunca vira caminho); entrega com `nosniff`. A rota `/midia/` só serve chaves `aaaa/mm/código.ext` — **backups no mesmo bucket nunca saem por ela** (há teste).

## Dados pessoais (LGPD)

- Mensagens de filiação e contato têm nome, e-mail, telefone. Cada envio exige **consentimento** marcado e a página de privacidade explica o uso.
- **Retenção:** mensagens são apagadas de vez após 12 meses (tarefa diária).
- **Acesso:** abrir um pedido de filiação grava quem abriu e quando (`acessos_mensagens`).
- **Direitos do titular:** o administrador baixa (`GET /api/lgpd/exportar`) ou apaga (`POST /api/lgpd/excluir`) tudo de um e-mail, pelo painel (**Mensagens**).
- **Backups** contêm dados pessoais e hashes de senha: bucket R2 privado, 12 cópias, sem acesso público.
- O Turnstile e o Resend processam dados fora do Brasil: cite-os na política de privacidade.

## Segredos

Segredos só em `wrangler secret` (nunca no repositório). O workflow `seguranca` roda **gitleaks**, `npm audit --omit=dev` e **CodeQL**; o Dependabot abre PRs semanais.

## O que não está coberto

- **Sem autenticação de dois fatores.** O requisito era e-mail e senha; recomenda-se senhas longas e únicas e poucos administradores.
- Sem recuperação de senha por e-mail: o administrador define uma nova em **Usuários**.
- Vulnerabilidades do `npm audit` em ferramentas de desenvolvimento (`wrangler`/`miniflare`: `sharp`, `undici`, `ws`) não vão para produção; acompanhe pelo Dependabot.
- O limite de requisições é por endereço: redes compartilhadas (escola, prefeitura) dividem a mesma cota.
