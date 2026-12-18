ALTER TABLE usuarios ALTER COLUMN email DROP NOT NULL;

CREATE TABLE favoritos_universos (
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    universo_id VARCHAR(40) NOT NULL CHECK (universo_id IN ('discover','radio','tools','collections')),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, universo_id)
);

CREATE INDEX favoritos_universos_usuario_idx ON favoritos_universos(usuario_id);
REVOKE ALL ON favoritos_universos FROM PUBLIC;
