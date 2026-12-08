# ADR 0004 — Painel com prévia ao vivo, sem editor visual livre

- **Status:** aceita
- **Contexto:** a diretoria não é técnica e quer ver o resultado antes de publicar. Um construtor de páginas livre (arrastar blocos em qualquer lugar) dá liberdade demais e quebra o visual do sindicato.
- **Decisão:** formulários guiados por módulo (lista + formulário + prévia lado a lado). A prévia mostra o site real, rola até o trecho que está sendo editado e o destaca. Texto longo usa um editor simples (negrito, títulos, listas, link, imagem) que **não aceita colar formatação**.
- **Alternativas:** editor de blocos completo (complexo e frágil), edição direta no site (exige sessão no site público).
- **Consequências:** (+) interface previsível, visual protegido, HTML limpo. (−) layout só muda por desenvolvimento, não pela diretoria.
