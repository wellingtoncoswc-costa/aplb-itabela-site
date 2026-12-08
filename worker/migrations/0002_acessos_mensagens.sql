-- Quem abriu cada pedido de filiação (dados pessoais): trilha de acesso exigida pela LGPD.
CREATE TABLE acessos_mensagens (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mensagem_id INTEGER NOT NULL REFERENCES mensagens (id) ON DELETE CASCADE,
  usuario_id INTEGER REFERENCES usuarios (id) ON DELETE SET NULL,
  em TEXT NOT NULL
);
CREATE INDEX idx_acessos_mensagem ON acessos_mensagens (mensagem_id);
