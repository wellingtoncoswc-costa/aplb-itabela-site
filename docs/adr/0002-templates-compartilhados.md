# ADR 0002 — Templates do site compartilhados entre Worker e painel

- **Status:** aceita
- **Contexto:** a prévia ao vivo só é confiável se for idêntica ao site publicado. Manter dois conjuntos de templates faria os dois divergirem.
- **Decisão:** os templates são funções puras (`dados → HTML seguro`) em `shared/src/site`, com `renderRota(caminho, consulta, dados, opções)` como ponto único. O Worker e o painel importam a mesma função. O HTML usa uma etiqueta `html\`\``que escapa tudo por padrão; só`raw()` (usado para conteúdo já sanitizado) injeta HTML.
- **Consequências:** (+) prévia fiel, testes de snapshot simples, proteção contra XSS por construção. (−) o painel carrega o código dos templates (~poucos KB); templates não podem usar APIs do Worker.
