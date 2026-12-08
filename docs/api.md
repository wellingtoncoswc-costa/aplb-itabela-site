# API

Base: o mesmo endereço do site (`https://aplbitabela.com.br`). Tudo em JSON, em português. A lista de recursos e seus campos vive em [`shared/src/schemas`](../shared/src/schemas) (uma fonte de verdade para API e painel).

## Autenticação e proteções

- **Sessão:** cookie `sessao` (`HttpOnly`, `Secure`, `SameSite=Lax`), válido por 7 dias. Sem sessão → `401`.
- **CSRF:** toda escrita (`POST`, `PUT`, `DELETE`) em `/api/*` exige o cabeçalho `X-Requested-With: painel`; sem ele → `403`. A única exceção é `/api/publico/*`.
- **Perfis:** `editor` (conteúdo) e `admin` (também usuários, menu, configurações, LGPD). Perfil insuficiente → `403`.
- **Limite:** 300 pedidos por minuto por endereço → `429`. Login: 5 erros por e-mail ou 20 por endereço em 15 min → `429`.
- Respostas da API levam `Cache-Control: no-store`.

## Formato de erro

```json
{ "erro": "Coloque um título para a notícia", "campos": { "titulo": "Coloque um título para a notícia" }, "codigo": "versao_desatualizada" }
```

`campos` aparece em erros de validação (cada chave é o nome do campo); `codigo` só em casos que o painel precisa distinguir.

| Status | Quando                                                                                                                               |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| 400    | Dados inválidos (`campos` diz quais)                                                                                                 |
| 401    | Sem sessão ou sessão expirada                                                                                                        |
| 403    | Perfil insuficiente ou falta do cabeçalho CSRF                                                                                       |
| 404    | Item ou tipo de conteúdo inexistente                                                                                                 |
| 409    | Conflito: `codigo: "versao_desatualizada"` (outra pessoa salvou antes), endereço repetido, mídia em uso, ação sobre o próprio acesso |
| 413    | Arquivo grande demais (foto 5 MB, PDF 20 MB)                                                                                         |
| 429    | Limite de pedidos                                                                                                                    |
| 500    | Erro nosso; a mensagem é genérica e o detalhe vai para o log                                                                         |

## Público (sem sessão)

| Método e rota                   | O que faz                                                                                                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/publico/mensagens`   | Recebe filiação ou contato. Valida (Zod), confere o Turnstile, limita por endereço, grava e avisa por e-mail. `201 {ok:true}` |
| `GET /midia/aaaa/mm/código.ext` | Entrega foto ou PDF do R2 (cache de 1 ano). Outras chaves → 404                                                               |
| `GET /…`                        | Páginas do site (HTML)                                                                                                        |

## Sessão

| Método e rota                            | Perfil | O que faz                                          |
| ---------------------------------------- | ------ | -------------------------------------------------- |
| `POST /api/auth/entrar` `{email, senha}` | —      | Abre a sessão; devolve `{id, nome, email, perfil}` |
| `POST /api/auth/sair`                    | sessão | Encerra a sessão atual                             |
| `GET /api/auth/eu`                       | sessão | Quem está com a sessão aberta                      |

## Conteúdo — API genérica por recurso

Recursos (`:recurso`): `noticias`, `eventos`, `doc_categorias`, `documentos`, `albuns`, `fotos`, `diretoria`, `escolas`, `paginas`, `faq`, `banners`, `atalhos`, `menu` (admin), `mensagens`, `usuarios` (admin).

| Método e rota                               | O que faz                                                                                                       |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `GET /api/r/:recurso`                       | Lista (sem itens na lixeira)                                                                                    |
| `POST /api/r/:recurso`                      | Cria. Itens ordenáveis entram no fim se não vier `ordem`. `201`                                                 |
| `GET /api/r/:recurso/:id`                   | Lê um item (em `mensagens` de filiação, registra quem abriu)                                                    |
| `PUT /api/r/:recurso/:id`                   | Atualiza. Corpo = campos do tipo + `atualizado_em` (a versão vista). Versão antiga → 409 `versao_desatualizada` |
| `DELETE /api/r/:recurso/:id`                | Move para a lixeira (30 dias)                                                                                   |
| `POST /api/r/:recurso/:id/restaurar`        | Tira da lixeira                                                                                                 |
| `PUT /api/r/:recurso/ordem` `{ids:[…]}`     | Define a ordem (só recursos ordenáveis)                                                                         |
| `GET /api/r/:recurso/:id/versoes`           | Versões anteriores do item                                                                                      |
| `POST /api/historico/:id/desfazer`          | Volta o item para aquela versão                                                                                 |
| `GET /api/lixeira`                          | `{itens:[{recurso,id,titulo,excluido_em}]}`                                                                     |
| `POST /api/r/usuarios/:id/encerrar-sessoes` | (admin) Encerra todas as sessões da pessoa                                                                      |

Regras especiais: notícia com `status: "agendado"` exige `publicar_em`; `slug` é gerado do título e não pode repetir; HTML de `corpo` e `resposta` passa por limpeza (lista de tags e atributos permitidos); usuário não pode desativar, rebaixar nem excluir o próprio acesso; senha segue a [política](seguranca.md#senhas) e trocá-la encerra as outras sessões.

## Mídia

| Método e rota                                   | O que faz                                                                                                   |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `GET /api/midias?tipo=imagem\|pdf`              | Lista arquivos enviados                                                                                     |
| `POST /api/midias` (multipart, campo `arquivo`) | Envia. Confere a assinatura do arquivo (JPEG, PNG, WebP, PDF). Arquivo idêntico devolve o existente (`200`) |
| `DELETE /api/midias/:id`                        | Apaga de vez; `409` se estiver em uso                                                                       |

## Painel

| Método e rota                         | Perfil | O que faz                                                           |
| ------------------------------------- | ------ | ------------------------------------------------------------------- |
| `GET /api/painel/resumo`              | sessão | `{mensagensNaoLidas, noticiasRascunho, proximosEventos}`            |
| `GET /api/previa/dados`               | sessão | Todos os dados do site, com rascunhos, para a prévia                |
| `GET /api/config` · `PUT /api/config` | admin  | Dados do núcleo (endereço, contatos, redes, rodapé)                 |
| `POST /api/semente`                   | admin  | Carrega o conteúdo de exemplo; só com o site vazio                  |
| `GET /painel/*`                       | —      | Arquivos do painel (página `index.html` para qualquer rota interna) |

## LGPD (admin)

| Método e rota                      | O que faz                                                      |
| ---------------------------------- | -------------------------------------------------------------- |
| `GET /api/lgpd/exportar?email=`    | Entrega tudo que o site guarda sobre a pessoa                  |
| `POST /api/lgpd/excluir` `{email}` | Apaga de vez as mensagens daquele e-mail; devolve `{apagadas}` |
