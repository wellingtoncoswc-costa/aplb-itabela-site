# Site + Painel APLB Itabela — Design

Data: 08/12/2026 · Cliente: APLB Sindicato, Núcleo Itabela · Fornecedor: Abby Systems (Wellington Costa de Souza)

## 1. Intenção

A diretoria do núcleo precisa manter o site oficial atualizado sem depender de técnico. Quem vai editar são membros da diretoria que usam WhatsApp e redes sociais, mas nunca mexeram em sistema de site. O painel tem que ser visual, animado e óbvio: a pessoa vê o resultado enquanto edita e entende o que aconteceu a cada clique.

O site público segue o protótipo aprovado (`Site APLB Itabela - prototipo.html`): estrutura de portal no estilo CAPREMI, cores e logo da APLB.

## 2. Objetivos

- Site público idêntico em aparência e estrutura ao protótipo, agora servido a partir de dados reais.
- Painel em `/painel` com os 11 módulos da proposta, cada um com **prévia ao vivo** do site ao lado do formulário.
- Publicação instantânea: clicou em Publicar, o site já mostra.
- Upload de fotos e PDFs arrastando o arquivo, com fotos reduzidas automaticamente.
- Tudo hospedado na Cloudflare (plano gratuito), em um único projeto.

## 3. Não objetivos (fora desta entrega)

- Edição clicando direto no site (opção 1, descartada).
- Área do filiado, carteirinha, envio de informativos por e-mail, feed do Instagram (opcionais pagos à parte).
- Fluxo de aprovação (editor envia, administrador aprova). Editor publica direto.
- Multi-idioma, comentários, newsletter.

## 4. Anti-objetivos (falharia mesmo funcionando)

- Um membro da diretoria não consegue publicar uma notícia com foto sozinho na primeira tentativa, depois do treinamento.
- A prévia mostra algo diferente do que vai ao ar.
- Uma foto de celular de 8 MB deixa o site lento.
- Alguém apaga algo importante sem querer e não há como voltar.

## 5. Restrições

- Cloudflare: Workers, D1 e R2, dentro do plano gratuito (100 mil requisições/dia no Worker, 5 GB no D1, 10 GB no R2).
- Português do Brasil em toda a interface.
- LGPD: dados de formulários (contato e filiação) visíveis só no painel; consentimento obrigatório no envio.
- O deploy sai do computador do Wellington (`wrangler deploy`) ou de um repositório GitHub ligado à Cloudflare. O ambiente de desenvolvimento do Claude não acessa a conta Cloudflare.

- **Domínio:** `aplbitabela.com.br` (site em `https://aplbitabela.com.br`, com `www` redirecionando para o domínio sem `www`; painel em `https://aplbitabela.com.br/painel`). O domínio é registrado no Registro.br e seus servidores DNS apontam para a Cloudflare. E-mail de contato padrão na semente: `contato@aplbitabela.com.br`.

## 6. Abordagens consideradas

| Abordagem                                                                 | Prós                                                                            | Contras                                                                |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **A. Um Worker: site renderizado no servidor + API + painel (escolhida)** | Publicação instantânea, um único deploy, bom SEO, site sempre ligado ao sistema | Cada visita passa pelo Worker (folga ampla no plano gratuito)          |
| B. Site estático regerado a cada publicação (Pages + build hook)          | Site marginalmente mais rápido                                                  | Publicação demora ~1 min; mais peças                                   |
| C. CMS pronto (Decap, TinaCMS)                                            | Rápido de montar                                                                | Interface genérica, mídia via Git, contra o "qualquer pessoa consegue" |

Wellington escolheu **A**, e o modo de edição **painel com prévia ao vivo** (no lugar de edição direta no site).

## 7. Arquitetura

```
                 ┌──────────── Cloudflare Worker (Hono) ────────────┐
visitante ──GET /...──▶ rotas do site ──▶ render(templates, dados) ──▶ HTML (cache 60 s)
diretoria ──/painel──▶ assets estáticos (React SPA)
painel ────/api/*───▶ API autenticada ──▶ D1 (dados)   R2 (fotos, PDFs)
visitante ──/midia/*─▶ leitura do R2 com cache longo
                 └──────────────────────────────────────────────────┘
```

- **Um repositório, três pastas:** `shared/` (templates do site + tipos), `worker/` (Hono: site, API, mídia), `painel/` (React + Vite).
- **Templates compartilhados:** o site é desenhado por funções TypeScript puras `renderX(dados) → string HTML`, em `shared/`. O Worker usa essas funções para servir o site; o painel importa **as mesmas funções** para desenhar a prévia num `iframe` (`srcdoc`). Isso garante prévia = site.
- **Cache:** páginas públicas com `Cache-Control` curto (60 s) e purga ao publicar (Cache API por URL). Mídia com cache de 1 ano (nome de arquivo com hash).
- **Rotas públicas** (URLs reais, sem `#`): `/`, `/noticias`, `/noticias/:slug`, `/agenda`, `/galeria`, `/galeria/:slug`, `/institucional/:pagina`, `/diretoria`, `/estrutura`, `/documentos/:categoria`, `/filie-se`, `/contato`, `/duvidas`, `/busca?q=`, `/mapa-do-site`, `/privacidade`, 404.

## 8. Dados (D1)

| Tabela             | Campos principais                                                                                                                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `usuarios`         | id, nome, email, senha_hash, perfil (`admin`/`editor`), ativo, criado_em                                                                                        |
| `sessoes`          | id (token), usuario_id, expira_em                                                                                                                               |
| `config`           | chave/valor JSON: endereço, telefone, horário, e-mail, redes sociais, links úteis, textos do rodapé                                                             |
| `menu`             | id, rotulo, link, pai_id, ordem                                                                                                                                 |
| `banners`          | id, etiqueta, titulo, texto, botao_texto, botao_link, estilo (`grafite`/`vermelho`/`claro`), ordem, ativo                                                       |
| `atalhos`          | id, rotulo, link, icone (de uma biblioteca fixa), ordem                                                                                                         |
| `noticias`         | id, slug, titulo, resumo, corpo (HTML sanitizado), capa_midia_id, categoria, destaque, status (`rascunho`/`publicado`/`agendado`), publicar_em, autor_id, datas |
| `eventos`          | id, titulo, data, hora, local, descricao, status                                                                                                                |
| `doc_categorias`   | id, grupo (`Publicações`/`Transparência`/`Legislação`), nome, slug, ordem                                                                                       |
| `documentos`       | id, categoria_id, numero, data, descricao, midia_id, status                                                                                                     |
| `albuns` / `fotos` | álbum: id, titulo, slug, data, capa; foto: id, album_id, midia_id, legenda, ordem                                                                               |
| `diretoria`        | id, nome, cargo, foto_midia_id, ordem                                                                                                                           |
| `escolas`          | id, escola, bairro, representante, ordem                                                                                                                        |
| `paginas`          | id, slug, titulo, corpo (HTML sanitizado)                                                                                                                       |
| `faq`              | id, pergunta, resposta, ordem                                                                                                                                   |
| `mensagens`        | id, tipo (`contato`/`filiacao`), dados JSON, lida, criado_em                                                                                                    |
| `midias`           | id, chave_r2, tipo, nome_original, tamanho, largura, altura, criado_em                                                                                          |
| `historico`        | id, tabela, registro_id, dados_anteriores JSON, usuario_id, acao, criado_em                                                                                     |

- **Lixeira e desfazer:** exclusão é lógica (`excluido_em`); a lixeira mostra os itens por 30 dias e permite restaurar. Cada alteração grava a versão anterior em `historico`, que alimenta "Desfazer" e "Ver versões anteriores".
- **Carga inicial:** os dados fictícios do protótipo entram como semente, para o site já nascer preenchido e a diretoria substituir aos poucos.

## 9. Painel

**Layout:** barra lateral com os módulos; área central com a lista ou o formulário; à direita, a prévia ao vivo do site (alternável entre computador e celular). No celular, a prévia vira uma aba.

**Módulos (11):** Notícias · Agenda · Documentos (Publicações, Transparência e Legislação, com categorias criadas pela diretoria) · Galeria · Diretoria · Páginas fixas · Banners e atalhos · Menu · Dúvidas frequentes · Mensagens · Usuários. Mais **Configurações** (contatos, endereço, redes, links úteis) e **Lixeira**.

**Princípios de interação:**

- Início do painel com ações grandes: "Publicar notícia", "Adicionar documento", "Trocar banner", "Ver mensagens (3 novas)".
- Prévia atualiza enquanto a pessoa digita (debounce de 300 ms), rolando até o trecho editado e destacando-o com um brilho rápido.
- Arrastar e soltar para fotos, PDFs e para reordenar (banners, menu, atalhos, diretoria, FAQ, fotos do álbum).
- Fotos redimensionadas no navegador antes do envio (máx. 1920 px, WebP, qualidade 0,82); recorte opcional da capa. PDFs até 20 MB.
- Botões com o verbo exato: "Publicar", "Salvar rascunho", "Mover para a lixeira". Toast de confirmação com "Desfazer" por 8 s.
- Animações com propósito: entrada de itens na lista, cartão que "voa" para a lista ao publicar, barra de progresso do upload, transição suave entre módulos. Respeita `prefers-reduced-motion`.
- Editor de texto simples (negrito, itálico, listas, links, títulos, imagem), sem colar formatação do Word.
- Validação em linguagem simples ("Coloque um título para a notícia"), nunca códigos de erro.

**Perfis:** Administrador (tudo, incluindo Usuários, Menu e Configurações) e Editor (conteúdo: Notícias, Agenda, Documentos, Galeria, Diretoria, Páginas, Banners e atalhos, FAQ, Mensagens).

## 10. Segurança

- Senha com PBKDF2-SHA256 (WebCrypto, 100 mil iterações, salt por usuário). Sessão em cookie `HttpOnly; Secure; SameSite=Lax`, validade 7 dias.
- Bloqueio de 15 minutos após 5 tentativas erradas por e-mail.
- Toda escrita na API exige sessão e verifica o perfil. Proteção CSRF por cabeçalho próprio + `SameSite`.
- HTML de notícias e páginas sanitizado no servidor (lista branca de tags).
- Upload: tipos permitidos (JPEG, PNG, WebP, PDF), checagem de tamanho e de assinatura do arquivo.
- Formulários públicos com Cloudflare Turnstile (anti-robô) e limite de envios por IP.
- Primeiro administrador criado por comando (`npm run criar-admin`); depois, administradores criam usuários e redefinem senhas pelo painel.
- **Entrada do painel:** só e-mail e senha (decisão do Wellington, opção A). Cloudflare Access na frente de `/painel` fica documentado em `docs/seguranca.md` como reforço opcional.
- **Cabeçalhos:** `Content-Security-Policy` (site e painel com políticas próprias; a prévia usa `iframe srcdoc` com `sandbox="allow-same-origin"` e sem scripts), `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Frame-Options: DENY` (exceto prévia interna), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restritiva.
- **Sessões:** novo token a cada login; trocar a senha encerra todas as sessões do usuário; administrador pode encerrar as sessões de qualquer usuário e desativá-lo.
- **Política de senha:** mínimo de 10 caracteres; recusa as 1 000 senhas mais comuns e senhas que contenham o e-mail, "aplb" ou "itabela".
- **Limite de requisições:** API do painel limitada a 300 requisições por minuto por sessão; login limitado por e-mail e por IP.
- **Segredos:** só via `wrangler secret`; `.dev.vars` no `.gitignore`; varredura de segredos (gitleaks) no CI.
- **Dependências:** Dependabot semanal, `npm audit --audit-level=high` e CodeQL no CI.
- **Backup:** além do Time Travel do D1, exportação semanal automática (Cron Trigger) do banco em JSON para o R2 (`backups/aaaa-mm-dd.json`), mantendo 12 semanas; restauração documentada.
- **LGPD:** mensagens de formulário apagadas após 12 meses (Cron Trigger diário); exportar e excluir os dados de uma pessoa pelo painel (admin); registro de acesso a mensagens de filiação (quem abriu e quando).
- **Testes de segurança no CI:** XSS em todos os campos de texto, acesso sem sessão e com perfil errado a cada rota, upload com assinatura falsa, CSRF, cabeçalhos presentes.

## 11. Formulários do site

Contato e Filie-se gravam em `mensagens` e aparecem no módulo Mensagens com contador de não lidas. Aviso por e-mail é opcional: se houver chave do Resend configurada (`RESEND_API_KEY`), envia para o e-mail definido em Configurações; sem a chave, só fica no painel.

## 12. Tecnologia

- Worker: TypeScript, Hono, D1 (SQL direto com consultas preparadas; migrações em `worker/migrations`), R2.
- Painel: React 18, Vite, TypeScript, Tailwind CSS, Motion (animações), TanStack Query, dnd-kit (arrastar), Tiptap (editor de texto).
- Site: HTML/CSS do protótipo convertido em templates; fontes Barlow e Barlow Condensed servidas localmente.
- Testes: Vitest para API e templates; teste de fumaça das rotas públicas com Miniflare.

## 13. Deploy

- `wrangler.toml` com bindings `DB` (D1) e `MIDIA` (R2), assets do painel servidos pelo próprio Worker.
- README em português com o passo a passo: criar D1 e R2, rodar migrações e semente, criar admin, `npm run deploy`, apontar o domínio.
- Ambiente local completo com `wrangler dev` para demonstração antes de subir.

## 14. Padrões de engenharia e documentação

Pedido do Wellington: o projeto deve ter documentação estrutural e de desenvolvimento completa e seguir boas práticas e padrões de projeto.

**Arquitetura em camadas (Worker):**

```
rotas HTTP (Hono)  →  controllers  →  services (regras de negócio)  →  repositories (D1)  /  storage (R2)
                         ↑ validação de entrada com Zod (DTOs)        ↑ interfaces, injetadas
```

- **Repository:** cada tabela tem um repositório com interface (`NoticiaRepository`) e implementação D1. Os services não conhecem SQL.
- **Service layer:** regras de negócio (publicar, agendar, mover para lixeira, registrar histórico) ficam nos services, testados com repositórios em memória.
- **Injeção de dependência:** um _composition root_ (`createContainer(env)`) monta repositórios, services e adaptadores por requisição. Sem dependência global.
- **Adapter/Strategy:** envio de e-mail (`Mailer` → `ResendMailer` | `NullMailer`), armazenamento de mídia (`MediaStorage` → `R2Storage` | `MemoryStorage` nos testes), relógio (`Clock`) para testes de agendamento.
- **DTOs e validação:** esquemas Zod compartilhados entre API e painel (`shared/schemas`), uma única fonte de verdade para tipos e validação.
- **Erros:** hierarquia de erros de domínio (`NaoEncontrado`, `NaoAutorizado`, `Invalido`) convertida em respostas HTTP por um middleware único, com mensagens em português.
- **Templates do site:** funções puras sem efeitos colaterais, testáveis por snapshot.
- **Painel:** organizado por módulo (`painel/src/modulos/noticias/...`), com camada de API tipada, hooks de dados (TanStack Query) separados dos componentes visuais e componentes de interface reutilizáveis em `painel/src/ui`.

**Qualidade de código:**

- TypeScript em modo `strict` em todo o monorepo (npm workspaces).
- ESLint + Prettier, com scripts `lint`, `format`, `typecheck`, `test`.
- Testes com Vitest: unidade (services, templates, schemas) e integração da API (Miniflare/`@cloudflare/vitest-pool-workers` com D1 real em memória).
- Commits no padrão Conventional Commits; `CHANGELOG.md` mantido.
- GitHub Actions: lint, typecheck, testes e build a cada push e pull request.

**Documentação (pasta `docs/`):**

| Documento                   | Conteúdo                                                                                                                       |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `README.md`                 | O que é, como rodar local, como publicar, links para o resto                                                                   |
| `docs/arquitetura.md`       | Visão geral, diagramas C4 (contexto, contêineres, componentes) em Mermaid, fluxos principais (publicar notícia, upload, login) |
| `docs/modelo-de-dados.md`   | Diagrama ER em Mermaid e dicionário de dados de cada tabela                                                                    |
| `docs/api.md`               | Endpoints, autenticação, formatos de requisição e resposta, códigos de erro                                                    |
| `docs/padroes-de-codigo.md` | Camadas, padrões adotados e por quê, convenções de nomes, como criar um novo módulo                                            |
| `docs/desenvolvimento.md`   | Ambiente local, scripts, testes, migrações, semente, depuração                                                                 |
| `docs/deploy.md`            | Passo a passo na Cloudflare (D1, R2, Turnstile, domínio, variáveis), rollback                                                  |
| `docs/seguranca.md`         | Autenticação, sessões, sanitização, uploads, LGPD                                                                              |
| `docs/manual-do-painel.md`  | Manual da diretoria, em linguagem simples                                                                                      |
| `docs/adr/`                 | Registros de decisão de arquitetura (um arquivo por decisão: Worker único, templates compartilhados, D1+R2, painel com prévia) |
| `CONTRIBUTING.md`           | Fluxo de branches, commits, revisão                                                                                            |
| `CHANGELOG.md`              | Histórico de versões                                                                                                           |

## 15. Decisões do Claude (para o Wellington conferir)

1. Sem fluxo de aprovação: Editor publica direto (a proposta não previa aprovação).
2. Notícias com status rascunho/publicado/agendado.
3. Exclusão vai para a lixeira por 30 dias, com histórico de versões.
4. URLs reais (`/noticias/assembleia-geral`) no lugar das rotas com `#` do protótipo.
5. Aviso de formulário por e-mail via Resend, opcional.
6. Turnstile nos formulários públicos.
7. Dados do protótipo entram como semente.
8. Código no repositório `wellingtoncoswc-costa/aplb-itabela-site`, com pull requests por etapa.

## 16. Em aberto para quem constrói

Escolha de componentes visuais, ícones, textos de ajuda e microanimações, desde que respeitem a seção 9.
