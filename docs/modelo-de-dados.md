# Modelo de dados

Banco: Cloudflare D1 (SQLite). O esquema vive em [`worker/migrations`](../worker/migrations). Arquivos (fotos, PDFs, backups) ficam no R2.

Regras gerais:

- Todo conteúdo tem `criado_em`, `atualizado_em` (texto ISO 8601 em UTC) e `excluido_em` (exclusão lógica: o item vai para a lixeira por 30 dias).
- `atualizado_em` também é a **versão** do item: o painel devolve o valor que viu e, se outra pessoa salvou antes, o servidor responde 409 `versao_desatualizada`.
- Slugs (endereços) são únicos e gerados do título.
- Chaves estrangeiras ficam ligadas; mídia em uso não pode ser apagada.

## Diagrama

```mermaid
erDiagram
  usuarios ||--o{ sessoes : "usuario_id"
  doc_categorias ||--o{ documentos : "categoria_id"
  albuns ||--o{ fotos : "album_id"
  mensagens ||--o{ acessos_mensagens : "mensagem_id"
  usuarios ||--o{ acessos_mensagens : "usuario_id"
```

## Dicionário de dados

Gerado a partir das migrações; confira as migrações em caso de dúvida.

### `usuarios`

Pessoas com acesso ao painel. A senha fica só como hash PBKDF2.

| Coluna          | Tipo    | Observações                                      |
| --------------- | ------- | ------------------------------------------------ |
| `id`            | INTEGER | chave primária                                   |
| `nome`          | TEXT    | obrigatório                                      |
| `email`         | TEXT    | obrigatório, único                               |
| `senha_hash`    | TEXT    | obrigatório, padrão ''                           |
| `perfil`        | TEXT    | obrigatório, valores: perfil ('admin', 'editor') |
| `ativo`         | INTEGER | obrigatório, padrão 1                            |
| `criado_em`     | TEXT    | obrigatório                                      |
| `atualizado_em` | TEXT    | obrigatório                                      |
| `excluido_em`   | TEXT    |                                                  |

### `sessoes`

Sessões abertas. O `id` é o hash SHA-256 do token do cookie; o token em si nunca é guardado.

| Coluna       | Tipo    | Observações             |
| ------------ | ------- | ----------------------- |
| `id`         | TEXT    | chave primária          |
| `usuario_id` | INTEGER | obrigatório, → usuarios |
| `expira_em`  | TEXT    | obrigatório             |
| `criado_em`  | TEXT    | obrigatório             |

### `config`

Pares chave/valor: dados do núcleo (`site`), versão do cache (`cache_versao`), controle da limpeza da lixeira.

| Coluna          | Tipo | Observações    |
| --------------- | ---- | -------------- |
| `chave`         | TEXT | chave primária |
| `valor`         | TEXT | obrigatório    |
| `atualizado_em` | TEXT | obrigatório    |

### `menu`

Itens do menu do site (2 níveis: `pai_id`).

| Coluna          | Tipo    | Observações            |
| --------------- | ------- | ---------------------- |
| `id`            | INTEGER | chave primária         |
| `rotulo`        | TEXT    | obrigatório            |
| `link`          | TEXT    | obrigatório, padrão '' |
| `pai_id`        | INTEGER |                        |
| `ordem`         | INTEGER | obrigatório, padrão 0  |
| `criado_em`     | TEXT    | obrigatório            |
| `atualizado_em` | TEXT    | obrigatório            |
| `excluido_em`   | TEXT    |                        |

### `banners`

Banners do início.

| Coluna          | Tipo    | Observações                                                                     |
| --------------- | ------- | ------------------------------------------------------------------------------- |
| `id`            | INTEGER | chave primária                                                                  |
| `etiqueta`      | TEXT    | obrigatório, padrão ''                                                          |
| `titulo`        | TEXT    | obrigatório                                                                     |
| `texto`         | TEXT    | obrigatório, padrão ''                                                          |
| `botao_texto`   | TEXT    | obrigatório, padrão ''                                                          |
| `botao_link`    | TEXT    | obrigatório, padrão ''                                                          |
| `estilo`        | TEXT    | obrigatório, padrão 'grafite', valores: estilo ('grafite', 'vermelho', 'claro') |
| `ordem`         | INTEGER | obrigatório, padrão 0                                                           |
| `ativo`         | INTEGER | obrigatório, padrão 1                                                           |
| `criado_em`     | TEXT    | obrigatório                                                                     |
| `atualizado_em` | TEXT    | obrigatório                                                                     |
| `excluido_em`   | TEXT    |                                                                                 |

### `atalhos`

Atalhos rápidos do início.

| Coluna          | Tipo    | Observações                   |
| --------------- | ------- | ----------------------------- |
| `id`            | INTEGER | chave primária                |
| `rotulo`        | TEXT    | obrigatório                   |
| `link`          | TEXT    | obrigatório                   |
| `icone`         | TEXT    | obrigatório, padrão 'contato' |
| `ordem`         | INTEGER | obrigatório, padrão 0         |
| `criado_em`     | TEXT    | obrigatório                   |
| `atualizado_em` | TEXT    | obrigatório                   |
| `excluido_em`   | TEXT    |                               |

### `noticias`

Notícias (rascunho, publicado ou agendado).

| Coluna          | Tipo    | Observações                                                                           |
| --------------- | ------- | ------------------------------------------------------------------------------------- |
| `id`            | INTEGER | chave primária                                                                        |
| `slug`          | TEXT    | obrigatório, único                                                                    |
| `titulo`        | TEXT    | obrigatório                                                                           |
| `resumo`        | TEXT    | obrigatório, padrão ''                                                                |
| `corpo`         | TEXT    | obrigatório, padrão ''                                                                |
| `capa_midia_id` | INTEGER |                                                                                       |
| `categoria`     | TEXT    | obrigatório                                                                           |
| `destaque`      | INTEGER | obrigatório, padrão 0                                                                 |
| `status`        | TEXT    | obrigatório, padrão 'rascunho', valores: status ('rascunho', 'publicado', 'agendado') |
| `publicar_em`   | TEXT    |                                                                                       |
| `autor_id`      | INTEGER |                                                                                       |
| `criado_em`     | TEXT    | obrigatório                                                                           |
| `atualizado_em` | TEXT    | obrigatório                                                                           |
| `excluido_em`   | TEXT    |                                                                                       |

### `eventos`

Agenda de eventos.

| Coluna          | Tipo    | Observações                                                                |
| --------------- | ------- | -------------------------------------------------------------------------- |
| `id`            | INTEGER | chave primária                                                             |
| `titulo`        | TEXT    | obrigatório                                                                |
| `data`          | TEXT    | obrigatório                                                                |
| `hora`          | TEXT    | obrigatório                                                                |
| `local`         | TEXT    | obrigatório                                                                |
| `descricao`     | TEXT    | obrigatório, padrão ''                                                     |
| `status`        | TEXT    | obrigatório, padrão 'publicado', valores: status ('rascunho', 'publicado') |
| `criado_em`     | TEXT    | obrigatório                                                                |
| `atualizado_em` | TEXT    | obrigatório                                                                |
| `excluido_em`   | TEXT    |                                                                            |

### `doc_categorias`

Categorias de documentos, em 3 grupos.

| Coluna          | Tipo    | Observações                                                                |
| --------------- | ------- | -------------------------------------------------------------------------- |
| `id`            | INTEGER | chave primária                                                             |
| `grupo`         | TEXT    | obrigatório, valores: grupo ('Publicações', 'Transparência', 'Legislação') |
| `nome`          | TEXT    | obrigatório                                                                |
| `slug`          | TEXT    | obrigatório, único                                                         |
| `ordem`         | INTEGER | obrigatório, padrão 0                                                      |
| `criado_em`     | TEXT    | obrigatório                                                                |
| `atualizado_em` | TEXT    | obrigatório                                                                |
| `excluido_em`   | TEXT    |                                                                            |

### `documentos`

Documentos em PDF por categoria.

| Coluna          | Tipo    | Observações                                                                |
| --------------- | ------- | -------------------------------------------------------------------------- |
| `id`            | INTEGER | chave primária                                                             |
| `categoria_id`  | INTEGER | obrigatório, → doc_categorias                                              |
| `numero`        | TEXT    | obrigatório                                                                |
| `data`          | TEXT    | obrigatório                                                                |
| `descricao`     | TEXT    | obrigatório, padrão ''                                                     |
| `midia_id`      | INTEGER |                                                                            |
| `status`        | TEXT    | obrigatório, padrão 'publicado', valores: status ('rascunho', 'publicado') |
| `criado_em`     | TEXT    | obrigatório                                                                |
| `atualizado_em` | TEXT    | obrigatório                                                                |
| `excluido_em`   | TEXT    |                                                                            |

### `albuns`

Álbuns da galeria.

| Coluna          | Tipo    | Observações        |
| --------------- | ------- | ------------------ |
| `id`            | INTEGER | chave primária     |
| `titulo`        | TEXT    | obrigatório        |
| `slug`          | TEXT    | obrigatório, único |
| `data`          | TEXT    | obrigatório        |
| `capa_midia_id` | INTEGER |                    |
| `criado_em`     | TEXT    | obrigatório        |
| `atualizado_em` | TEXT    | obrigatório        |
| `excluido_em`   | TEXT    |                    |

### `fotos`

Fotos de cada álbum.

| Coluna          | Tipo    | Observações            |
| --------------- | ------- | ---------------------- |
| `id`            | INTEGER | chave primária         |
| `album_id`      | INTEGER | obrigatório, → albuns  |
| `midia_id`      | INTEGER | obrigatório            |
| `legenda`       | TEXT    | obrigatório, padrão '' |
| `ordem`         | INTEGER | obrigatório, padrão 0  |
| `criado_em`     | TEXT    | obrigatório            |
| `atualizado_em` | TEXT    | obrigatório            |
| `excluido_em`   | TEXT    |                        |

### `diretoria`

Membros da diretoria.

| Coluna          | Tipo    | Observações           |
| --------------- | ------- | --------------------- |
| `id`            | INTEGER | chave primária        |
| `nome`          | TEXT    | obrigatório           |
| `cargo`         | TEXT    | obrigatório           |
| `foto_midia_id` | INTEGER |                       |
| `ordem`         | INTEGER | obrigatório, padrão 0 |
| `criado_em`     | TEXT    | obrigatório           |
| `atualizado_em` | TEXT    | obrigatório           |
| `excluido_em`   | TEXT    |                       |

### `escolas`

Representantes por escola.

| Coluna          | Tipo    | Observações            |
| --------------- | ------- | ---------------------- |
| `id`            | INTEGER | chave primária         |
| `escola`        | TEXT    | obrigatório            |
| `bairro`        | TEXT    | obrigatório, padrão '' |
| `representante` | TEXT    | obrigatório            |
| `ordem`         | INTEGER | obrigatório, padrão 0  |
| `criado_em`     | TEXT    | obrigatório            |
| `atualizado_em` | TEXT    | obrigatório            |
| `excluido_em`   | TEXT    |                        |

### `paginas`

Páginas fixas (ex.: privacidade).

| Coluna          | Tipo    | Observações            |
| --------------- | ------- | ---------------------- |
| `id`            | INTEGER | chave primária         |
| `slug`          | TEXT    | obrigatório, único     |
| `titulo`        | TEXT    | obrigatório            |
| `corpo`         | TEXT    | obrigatório, padrão '' |
| `criado_em`     | TEXT    | obrigatório            |
| `atualizado_em` | TEXT    | obrigatório            |
| `excluido_em`   | TEXT    |                        |

### `faq`

Dúvidas frequentes.

| Coluna          | Tipo    | Observações            |
| --------------- | ------- | ---------------------- |
| `id`            | INTEGER | chave primária         |
| `pergunta`      | TEXT    | obrigatório            |
| `resposta`      | TEXT    | obrigatório, padrão '' |
| `ordem`         | INTEGER | obrigatório, padrão 0  |
| `criado_em`     | TEXT    | obrigatório            |
| `atualizado_em` | TEXT    | obrigatório            |
| `excluido_em`   | TEXT    |                        |

### `mensagens`

Pedidos de filiação e contatos recebidos pelo site. `dados` é JSON. Apagadas de vez após 12 meses.

| Coluna          | Tipo    | Observações                                        |
| --------------- | ------- | -------------------------------------------------- |
| `id`            | INTEGER | chave primária                                     |
| `tipo`          | TEXT    | obrigatório, valores: tipo ('contato', 'filiacao') |
| `dados`         | TEXT    | obrigatório                                        |
| `lida`          | INTEGER | obrigatório, padrão 0                              |
| `criado_em`     | TEXT    | obrigatório                                        |
| `atualizado_em` | TEXT    | obrigatório                                        |
| `excluido_em`   | TEXT    |                                                    |

### `midias`

Fotos e PDFs enviados; o arquivo fica no R2 (`chave_r2`).

| Coluna          | Tipo    | Observações                                  |
| --------------- | ------- | -------------------------------------------- |
| `id`            | INTEGER | chave primária                               |
| `chave_r2`      | TEXT    | obrigatório, único                           |
| `tipo`          | TEXT    | obrigatório, valores: tipo ('imagem', 'pdf') |
| `nome_original` | TEXT    | obrigatório                                  |
| `tamanho`       | INTEGER | obrigatório                                  |
| `largura`       | INTEGER |                                              |
| `altura`        | INTEGER |                                              |
| `criado_em`     | TEXT    | obrigatório                                  |
| `atualizado_em` | TEXT    | obrigatório                                  |
| `excluido_em`   | TEXT    |                                              |

### `historico`

Versões anteriores de cada item (permite ver e desfazer).

| Coluna             | Tipo    | Observações                                                               |
| ------------------ | ------- | ------------------------------------------------------------------------- |
| `id`               | INTEGER | chave primária                                                            |
| `tabela`           | TEXT    | obrigatório                                                               |
| `registro_id`      | INTEGER | obrigatório                                                               |
| `dados_anteriores` | TEXT    |                                                                           |
| `usuario_id`       | INTEGER |                                                                           |
| `acao`             | TEXT    | obrigatório, valores: acao ('criar', 'atualizar', 'excluir', 'restaurar') |
| `criado_em`        | TEXT    | obrigatório                                                               |

### `tentativas`

Contadores para limites (login, formulários, requisições por minuto).

| Coluna  | Tipo    | Observações    |
| ------- | ------- | -------------- |
| `id`    | INTEGER | chave primária |
| `tipo`  | TEXT    | obrigatório    |
| `chave` | TEXT    | obrigatório    |
| `em`    | TEXT    | obrigatório    |

### `acessos_mensagens`

Quem abriu cada pedido de filiação (trilha LGPD).

| Coluna        | Tipo    | Observações              |
| ------------- | ------- | ------------------------ |
| `id`          | INTEGER | chave primária           |
| `mensagem_id` | INTEGER | obrigatório, → mensagens |
| `usuario_id`  | INTEGER | → usuarios               |
| `em`          | TEXT    | obrigatório              |

## Como mudar o banco

Nunca edite uma migração já aplicada. Crie `worker/migrations/000N_descricao.sql`, rode `npm test` (as migrações são aplicadas em um D1 de teste) e aplique com `npx wrangler d1 migrations apply aplb-itabela --remote`. Veja [deploy](deploy.md).
