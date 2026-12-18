CREATE TABLE auditoria_seguranca (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    uid_firebase VARCHAR(128),
    usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    acao VARCHAR(80) NOT NULL,
    recurso VARCHAR(220) NOT NULL,
    resultado VARCHAR(20) NOT NULL CHECK (resultado IN ('SUCESSO','NEGADO','ERRO')),
    detalhe VARCHAR(500)
);

CREATE INDEX auditoria_seguranca_criada_idx ON auditoria_seguranca(criado_em DESC);
CREATE INDEX auditoria_seguranca_uid_idx ON auditoria_seguranca(uid_firebase, criado_em DESC);
REVOKE ALL ON auditoria_seguranca FROM PUBLIC;
