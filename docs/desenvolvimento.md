# Desenvolvimento

## Requisitos

Node 22 ou mais novo e npm. Não precisa de conta na Cloudflare para desenvolver: `wrangler dev` usa D1 e R2 simulados em `.wrangler/`.

## Primeiros passos

```bash
npm install
npm run db:migrar:local                          # cria as tabelas no banco local
npm run criar-admin -- --email voce@exemplo.com --nome "Seu Nome"   # mostra uma senha provisória
npm run dev                                      # compila o painel e abre o Worker em http://localhost:8787
```

Com o site vazio, entre em `/painel/`, abra **Configurações** e use **Carregar conteúdo de exemplo**.

Para trabalhar só no painel com recarga rápida: `npm run dev -w @aplb/painel` (Vite, `http://localhost:5173/painel/`); as chamadas à API precisam do Worker rodando.

## Scripts

| Comando                  | O que faz                                            |
| ------------------------ | ---------------------------------------------------- |
| `npm run lint`           | ESLint em tudo                                       |
| `npm run format`         | Prettier                                             |
| `npm run typecheck`      | `tsc` em `shared`, `worker` e `painel`               |
| `npm test`               | Todos os testes (o do Worker compila o painel antes) |
| `npm run build`          | Compila o painel e monta `dist/`                     |
| `npm run docs:verificar` | Confere documentos obrigatórios e links              |
| `npm run deploy`         | Build + `wrangler deploy` (veja [deploy](deploy.md)) |

## Testes

- **shared** (Vitest): schemas e templates do site.
- **worker** (`@cloudflare/vitest-pool-workers`): API completa com D1 e R2 reais em memória; relógio fixo (`RelogioFixo`) para agendamentos e retenção. Cada teste limpa o banco (`limparBanco`) e usa uma versão de cache nova.
- **painel** (Vitest + Testing Library, jsdom): telas e formulários com `fetch` simulado (`simularApi`).

Faça o teste que falha primeiro, depois o código mínimo. Veja [CONTRIBUTING](../CONTRIBUTING.md).

## Migrações

Arquivos `worker/migrations/NNNN_nome.sql`, em ordem. Nunca edite uma já aplicada. Local: `npm run db:migrar:local`. Produção: `npm run db:migrar:remoto` (faça [backup](deploy.md#backup-e-restauracao) antes).

## Depuração

- `npx wrangler tail` mostra os logs do Worker em produção; erros inesperados aparecem como `Erro inesperado`.
- Banco local: `npx wrangler d1 execute aplb-itabela --local --command "SELECT * FROM usuarios"`.
- Esqueceu a senha de desenvolvimento: rode `criar-admin` com outro e-mail.
- A prévia branca no painel costuma ser erro em `/api/previa/dados`: veja a aba Rede do navegador.
