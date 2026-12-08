# APLB Itabela — site e painel

Site institucional da APLB Sindicato, Núcleo Itabela (BA), com **painel de gestão de conteúdo** e prévia ao vivo. Tudo roda em um único Worker da Cloudflare (D1 + R2). Domínio: `aplbitabela.com.br`.

## Estrutura

| Pasta      | O que tem                                                                           |
| ---------- | ----------------------------------------------------------------------------------- |
| `shared/`  | Schemas Zod, tipos e templates do site (usados pelo Worker e pela prévia do painel) |
| `worker/`  | Worker Hono: site, API, mídia, banco D1, tarefas agendadas                          |
| `painel/`  | Painel de gestão (React + Vite)                                                     |
| `scripts/` | Montagem de `dist/` e verificação da documentação                                   |
| `docs/`    | Arquitetura, API, deploy, segurança, manual, decisões                               |

## Rodar localmente

```bash
npm install
npm run db:migrar:local
npm run criar-admin -- --email voce@exemplo.com --nome "Seu Nome"
npm run dev            # http://localhost:8787  (painel em /painel/)
```

Antes de enviar uma mudança: `npm run lint && npm run typecheck && npm test && npm run docs:verificar`.

## Publicar

Passo a passo em [docs/deploy.md](docs/deploy.md) (D1, R2, Turnstile, Resend, domínio, rollback).

## Documentação

- [Arquitetura](docs/arquitetura.md) · [Modelo de dados](docs/modelo-de-dados.md) · [API](docs/api.md)
- [Padrões de código](docs/padroes-de-codigo.md) · [Desenvolvimento](docs/desenvolvimento.md)
- [Deploy](docs/deploy.md) · [Segurança](docs/seguranca.md) · [Manual do painel](docs/manual-do-painel.md)
- [Decisões de arquitetura (ADR)](docs/adr/0001-worker-unico.md) · [Decisões da implementação](docs/decisoes-da-implementacao.md) · [Como contribuir](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)
- Projeto original: [design](docs/superpowers/specs/2026-12-08-aplb-cms-design.md) e [plano](docs/superpowers/plans/2026-12-08-aplb-cms.md)
