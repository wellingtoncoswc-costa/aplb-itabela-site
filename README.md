# APLB Itabela — site e painel

Site institucional da APLB Sindicato, Núcleo Itabela, com painel de gestão de conteúdo, hospedados num único Worker da Cloudflare (D1 + R2).

Domínio: `aplbitabela.com.br`.

## Estrutura

| Pasta     | O que tem                                                                           |
| --------- | ----------------------------------------------------------------------------------- |
| `shared/` | Schemas Zod, tipos e templates do site (usados pelo Worker e pela prévia do painel) |
| `worker/` | Worker Hono: site, API, mídia, banco D1                                             |
| `painel/` | Painel de gestão (React + Vite)                                                     |
| `docs/`   | Design, plano, arquitetura e manuais                                                |

## Como rodar

```bash
npm install
npm run lint && npm run typecheck && npm test
```

A documentação completa será entregue na Tarefa 15 do plano (`docs/superpowers/plans/`).
