# Arquitetura

Um único Cloudflare Worker entrega **o site público, o painel de gestão e a API**. Banco no D1, arquivos no R2.

## Contexto (C4 nível 1)

```mermaid
flowchart LR
  visitante([Visitante do site])
  editor([Diretoria / editor])
  admin([Administrador])
  subgraph cf[Cloudflare]
    sistema[APLB Itabela<br/>site + painel + API]
  end
  turnstile[[Turnstile<br/>anti-robô]]
  resend[[Resend<br/>e-mail]]
  visitante -->|lê o site, envia filiação e contato| sistema
  editor -->|edita conteúdo| sistema
  admin -->|usuários, menu, configurações| sistema
  sistema --> turnstile
  sistema --> resend
```

## Contêineres (C4 nível 2)

```mermaid
flowchart TB
  nav[Navegador]
  subgraph worker[Worker único]
    site[Site público<br/>HTML renderizado no servidor]
    spa[Painel<br/>React, arquivos estáticos em /painel]
    api[API JSON /api/*]
  end
  d1[(D1<br/>conteúdo, usuários, histórico)]
  r2[(R2<br/>fotos, PDFs, backups)]
  cache[(Cache API<br/>páginas do site)]
  nav --> site
  nav --> spa
  spa --> api
  site --> cache
  site --> d1
  api --> d1
  api --> r2
  site --> r2
```

## Componentes do Worker (C4 nível 3)

```mermaid
flowchart LR
  rotas[Rotas Hono<br/>worker/src/http] --> serv[Services<br/>regras de negócio]
  serv --> repos[Repositórios<br/>D1]
  serv --> ad[Adaptadores<br/>Mailer, Storage, Turnstile, Relógio]
  site[shared/site<br/>templates puros] --- serv
  schemas[shared/schemas<br/>Zod] --- rotas
  schemas --- serv
  schemas --- painel[painel React]
  site --- painel
```

Camadas e responsabilidades estão em [padrões de código](padroes-de-codigo.md).

## Fluxos principais

### Publicar uma notícia

```mermaid
sequenceDiagram
  participant P as Painel
  participant A as API (/api/r/noticias)
  participant S as ConteudoService
  participant D as D1
  participant C as Cache
  P->>A: POST com X-Requested-With e cookie de sessão
  A->>S: criar(corpo, usuário)
  S->>S: valida (Zod), limpa o HTML, gera o endereço
  S->>D: grava item e versão no histórico
  S->>C: troca a versão do cache (site atualiza)
  A-->>P: 201 + item
  P->>P: toast "Notícia publicada" com Desfazer; prévia recarrega
```

### Enviar uma foto

O painel reduz a foto no navegador (lado maior até 1920 px, WebP), envia por `POST /api/midias`; o Worker confere a assinatura do arquivo (não confia na extensão), limita o tamanho, grava no R2 com chave `aaaa/mm/<hash>.<ext>` e registra em `midias`. Foto igual não é gravada duas vezes.

### Entrar no painel

E-mail e senha → `POST /api/auth/entrar` → o Worker confere o hash (PBKDF2), cria uma sessão e devolve um cookie `HttpOnly; Secure; SameSite=Lax`. O banco guarda só o hash do token. Detalhes em [segurança](seguranca.md).

### Prévia ao vivo

O painel baixa os dados do site (`/api/previa/dados`, inclui rascunhos), troca o item em edição pelo que está no formulário e chama `renderRota` — **a mesma função** que o Worker usa para o site — dentro de um `iframe`. Por isso a prévia é fiel ([ADR 0004](adr/0004-painel-com-previa.md)).

## Cache

O site é guardado no Cache API com uma versão (`config.cache_versao`). Qualquer alteração troca a versão e todas as páginas antigas deixam de ser usadas — sem lista de endereços para limpar.

## Tarefas automáticas

| Quando                             | O que faz                                                                   |
| ---------------------------------- | --------------------------------------------------------------------------- |
| Todo dia, 06:00 UTC                | Apaga mensagens com mais de 12 meses, tentativas antigas e sessões vencidas |
| Segunda, 07:00 UTC                 | Backup do banco em `backups/AAAA-MM-DD.json` no R2 (guarda 12)              |
| Primeira consulta do dia à lixeira | Apaga de vez o que está lá há mais de 30 dias                               |
