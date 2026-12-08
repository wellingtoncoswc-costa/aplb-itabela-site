# ADR 0001 — Um único Worker para site, painel e API

- **Status:** aceita
- **Contexto:** o núcleo tem uma pessoa de TI voluntária e orçamento mínimo. Três aplicações separadas (site, painel, API) triplicam configuração, domínios, CORS e deploys.
- **Decisão:** um Worker Hono serve o site (HTML no servidor), o painel (arquivos estáticos em `/painel`, via binding `ASSETS`) e a API em `/api/*`. O mesmo domínio elimina CORS e permite o cookie de sessão `HttpOnly; Secure; SameSite=Lax`, sem configuração de origens cruzadas.
- **Consequências:** (+) um deploy, um domínio, um conjunto de segredos. (−) um erro de deploy afeta tudo; mitigado por testes e por `wrangler rollback` ([deploy](../deploy.md)). Se o tráfego crescer muito, o painel pode sair para outro Worker sem mudar a API.
