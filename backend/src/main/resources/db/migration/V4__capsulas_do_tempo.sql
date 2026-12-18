-- O conteúdo privado é cifrado na aplicação. O navegador recebe apenas metadados antes da abertura.
CREATE TABLE capsulas_tempo (
    id UUID PRIMARY KEY,
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    edicao INTEGER NOT NULL CHECK (edicao BETWEEN 2000 AND 9999),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    abertura_em TIMESTAMPTZ NOT NULL,
    conteudo_cifrado BYTEA NOT NULL CHECK (octet_length(conteudo_cifrado) BETWEEN 29 AND 32768),
    CHECK (abertura_em > criado_em),
    UNIQUE (usuario_id, edicao)
);
REVOKE ALL ON capsulas_tempo FROM PUBLIC;

-- Em staging, o runtime já existe. No PostgreSQL temporário dos testes,
-- a role é criada separadamente e recebe o script de privilégios.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'kiwi_runtime') THEN
        GRANT SELECT, INSERT, DELETE ON public.capsulas_tempo TO kiwi_runtime;
    END IF;
END;
$$;
