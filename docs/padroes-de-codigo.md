# Padrões de código

## Camadas do Worker

```
Rota Hono (worker/src/http)  →  Service (regras)  →  Repositório (D1)  /  Adaptador (R2, e-mail, Turnstile, relógio)
        ↑ entrada validada com Zod (shared/schemas)
```

| Camada       | Pasta                                                   | Faz                                                                | Não faz                   |
| ------------ | ------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------- |
| Rotas        | `worker/src/http`                                       | Lê a requisição, chama um service, devolve JSON/HTML               | Regra de negócio, SQL     |
| Services     | `worker/src/services`                                   | Validação, permissões, histórico, cache, regras (agendar, lixeira) | Conhecer SQL ou `Request` |
| Repositórios | `worker/src/repos`, `worker/src/infra/d1-repository.ts` | SQL parametrizado                                                  | Regra de negócio          |
| Adaptadores  | `worker/src/infra`                                      | `Mailer`, `Storage`, `VerificadorTurnstile`, `Relogio`             | —                         |
| Templates    | `shared/src/site`                                       | Dados → HTML (funções puras)                                       | Acessar banco ou rede     |

## Padrões adotados (e por quê)

- **Composition root / injeção manual:** `createContainer(env, ctx, sobrescrever?)` monta tudo por requisição. Sem globais; os testes trocam relógio, armazenamento, e-mail.
- **Repository + catálogo de recursos:** `RECURSOS` em `worker/src/repos/recursos.ts` descreve cada tabela (colunas, únicos, booleanos, schema, perfil). Um repositório genérico (`D1Repositorio`) e um em memória (`MemoriaRepositorio`) cumprem o mesmo contrato, validado pelo mesmo teste.
- **Template Method:** `ConteudoService` define o fluxo (validar → `antesDeSalvar` → gravar → histórico → cache → `depoisDeSalvar`). `NoticiaService`, `UsuarioService`… sobrescrevem só os ganchos.
- **Adapter/Strategy:** `ResendMailer` | `NullMailer`; `R2Storage` | `MemoriaStorage`; `TurnstileCloudflare` | `TurnstileSempreValido`.
- **Erros de domínio:** `NaoEncontrado`, `NaoAutorizado`, `Proibido`, `Invalido`, `Conflito`, `LimiteExcedido`, `ArquivoGrande` (todos `ErroApp` com status, `campos` e `codigo`). Um único `tratarErro` converte em resposta.
- **Fonte única de verdade:** schemas Zod em `shared` geram tipos e validação para servidor e painel; `NOMES_RECURSOS` vem de lá.
- **Painel:** módulos descritos por `ConfigModulo` (`painel/src/modulos/registro.ts`). Lista, formulário, validação de erros por campo e prévia nascem da configuração. Dados via TanStack Query (`src/api`), componentes de interface em `src/ui`.

## Convenções

- Código e nomes em **português** (domínio do cliente), exceto termos técnicos consagrados. Mensagens para a pessoa: frases simples, sem jargão, dizendo o que fazer.
- TypeScript `strict`. Sem `any` (o ESLint reprova). Arquivos pequenos, uma responsabilidade.
- Commits: [Conventional Commits](https://www.conventionalcommits.org/pt-br/).
- SQL só com `?`; nunca montar SQL com texto vindo de fora.
- HTML do site só pela etiqueta `html\`\``; `raw()` apenas para HTML já limpo.

## Como criar um novo tipo de conteúdo

1. Crie o schema em `shared/src/schemas/<tipo>.ts` (entrada + registro) e exporte em `index.ts`; acrescente o nome em `NOMES_RECURSOS`.
2. Crie uma migração em `worker/migrations/` com a tabela (colunas de sistema: `criado_em`, `atualizado_em`, `excluido_em`).
3. Registre em `RECURSOS` (colunas, únicos, `ordenavel`, `perfil`, schemas). Se tiver regra própria, crie uma subclasse de `ConteudoService` em `ESPECIAIS`.
4. Inclua os dados em `SiteData`/`carregarDados` e o template em `shared/src/site/paginas`.
5. No painel, acrescente a `ConfigModulo` em `registro.ts` e a rota em `rotas.tsx`.
6. Testes: o teste de contrato dos repositórios e o `recursos.test.ts` (um caso por recurso) já cobrem o básico; acrescente os casos específicos.
