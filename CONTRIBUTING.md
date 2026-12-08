# Como contribuir

## Fluxo

1. Crie uma branch a partir de `main`: `feat/<assunto>`, `fix/<assunto>` ou `docs/<assunto>`.
2. Escreva primeiro o teste que falha, depois o código mínimo que o faz passar.
3. Antes de abrir o pull request, rode `npm run lint && npm run typecheck && npm test`.
4. Abra o pull request. O CI precisa estar verde para fazer o merge.

## Commits

Usamos [Conventional Commits](https://www.conventionalcommits.org/pt-br/): `feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`, com escopo opcional (`feat(painel): ...`).

## Padrões de código

Veja [padrões de código](docs/padroes-de-codigo.md) (camadas, repositórios, injeção de dependência e convenções de nomes).
