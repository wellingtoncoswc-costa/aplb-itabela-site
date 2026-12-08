-- Esquema inicial. Convenções: datas em ISO 8601 (texto); exclusão lógica em `excluido_em`;
-- `atualizado_em` serve de versão para o controle de edição simultânea.

CREATE TABLE usuarios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL DEFAULT '',
  perfil TEXT NOT NULL CHECK (perfil IN ('admin', 'editor')),
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE sessoes (
  id TEXT PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios (id),
  expira_em TEXT NOT NULL,
  criado_em TEXT NOT NULL
);
CREATE INDEX idx_sessoes_usuario ON sessoes (usuario_id);

CREATE TABLE config (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL,
  atualizado_em TEXT NOT NULL
);

CREATE TABLE menu (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rotulo TEXT NOT NULL,
  link TEXT NOT NULL DEFAULT '',
  pai_id INTEGER,
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE banners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  etiqueta TEXT NOT NULL DEFAULT '',
  titulo TEXT NOT NULL,
  texto TEXT NOT NULL DEFAULT '',
  botao_texto TEXT NOT NULL DEFAULT '',
  botao_link TEXT NOT NULL DEFAULT '',
  estilo TEXT NOT NULL DEFAULT 'grafite' CHECK (estilo IN ('grafite', 'vermelho', 'claro')),
  ordem INTEGER NOT NULL DEFAULT 0,
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE atalhos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rotulo TEXT NOT NULL,
  link TEXT NOT NULL,
  icone TEXT NOT NULL DEFAULT 'contato',
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE noticias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  titulo TEXT NOT NULL,
  resumo TEXT NOT NULL DEFAULT '',
  corpo TEXT NOT NULL DEFAULT '',
  capa_midia_id INTEGER,
  categoria TEXT NOT NULL,
  destaque INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho', 'publicado', 'agendado')),
  publicar_em TEXT,
  autor_id INTEGER,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);
CREATE INDEX idx_noticias_status ON noticias (status, publicar_em);

CREATE TABLE eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  data TEXT NOT NULL,
  hora TEXT NOT NULL,
  local TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'publicado' CHECK (status IN ('rascunho', 'publicado')),
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);
CREATE INDEX idx_eventos_data ON eventos (data);

CREATE TABLE doc_categorias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  grupo TEXT NOT NULL CHECK (grupo IN ('Publicações', 'Transparência', 'Legislação')),
  nome TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE documentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  categoria_id INTEGER NOT NULL REFERENCES doc_categorias (id),
  numero TEXT NOT NULL,
  data TEXT NOT NULL,
  descricao TEXT NOT NULL DEFAULT '',
  midia_id INTEGER,
  status TEXT NOT NULL DEFAULT 'publicado' CHECK (status IN ('rascunho', 'publicado')),
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);
CREATE INDEX idx_documentos_categoria ON documentos (categoria_id, status);

CREATE TABLE albuns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  data TEXT NOT NULL,
  capa_midia_id INTEGER,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE fotos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  album_id INTEGER NOT NULL REFERENCES albuns (id),
  midia_id INTEGER NOT NULL,
  legenda TEXT NOT NULL DEFAULT '',
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);
CREATE INDEX idx_fotos_album ON fotos (album_id, ordem);

CREATE TABLE diretoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  cargo TEXT NOT NULL,
  foto_midia_id INTEGER,
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE escolas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  escola TEXT NOT NULL,
  bairro TEXT NOT NULL DEFAULT '',
  representante TEXT NOT NULL,
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE paginas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  titulo TEXT NOT NULL,
  corpo TEXT NOT NULL DEFAULT '',
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE faq (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  pergunta TEXT NOT NULL,
  resposta TEXT NOT NULL DEFAULT '',
  ordem INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE mensagens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL CHECK (tipo IN ('contato', 'filiacao')),
  dados TEXT NOT NULL,
  lida INTEGER NOT NULL DEFAULT 0,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);
CREATE INDEX idx_mensagens_lida ON mensagens (lida, criado_em);

CREATE TABLE midias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chave_r2 TEXT NOT NULL UNIQUE,
  tipo TEXT NOT NULL CHECK (tipo IN ('imagem', 'pdf')),
  nome_original TEXT NOT NULL,
  tamanho INTEGER NOT NULL,
  largura INTEGER,
  altura INTEGER,
  criado_em TEXT NOT NULL,
  atualizado_em TEXT NOT NULL,
  excluido_em TEXT
);

CREATE TABLE historico (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tabela TEXT NOT NULL,
  registro_id INTEGER NOT NULL,
  dados_anteriores TEXT,
  usuario_id INTEGER,
  acao TEXT NOT NULL CHECK (acao IN ('criar', 'atualizar', 'excluir', 'restaurar')),
  criado_em TEXT NOT NULL
);
CREATE INDEX idx_historico_registro ON historico (tabela, registro_id, id);

-- Limites de tentativa (login e formulários públicos): uma linha por tentativa, limpa por cron.
CREATE TABLE tentativas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,
  chave TEXT NOT NULL,
  em TEXT NOT NULL
);
CREATE INDEX idx_tentativas ON tentativas (tipo, chave, em);
