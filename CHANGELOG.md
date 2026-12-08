# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/); versões seguem [SemVer](https://semver.org/lang/pt-BR/).

## [1.0.0] — 2026-12-08

### Adicionado

- Site público renderizado no Worker (início, notícias, agenda, documentos, galeria, diretoria, estrutura, dúvidas, filie-se, contato, busca, mapa do site) com cache versionado.
- API de conteúdo para 15 tipos, com histórico de versões, lixeira de 30 dias, controle de versão otimista e sanitização de HTML.
- Painel de gestão (React) com prévia ao vivo, formulários guiados, upload com redução de fotos, editor de texto simples, listas arrastáveis e rascunho local.
- Segurança: login por e-mail e senha, política de senhas, sessões encerráveis, CSRF, CSP com hash, HSTS, limite de requisições, Turnstile no formulário público.
- LGPD: consentimento, retenção de 12 meses, trilha de acesso a filiações, exportação e exclusão por e-mail.
- Backup semanal do banco no R2 (12 cópias) e tarefas de limpeza diárias.
- Documentação estrutural, de desenvolvimento, de deploy e manual da diretoria; CI com lint, tipos, testes, build, gitleaks, `npm audit` e CodeQL.
