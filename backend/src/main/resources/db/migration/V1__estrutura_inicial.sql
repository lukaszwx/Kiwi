-- A primeira migração contém apenas os dados estruturais necessários à fundação.
-- O identificador da conta Firebase nunca serve como autorização sozinho.
CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    firebase_uid VARCHAR(128) NOT NULL UNIQUE,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    papel VARCHAR(20) NOT NULL DEFAULT 'USUARIO' CHECK (papel IN ('USUARIO','ADMIN')),
    status VARCHAR(20) NOT NULL DEFAULT 'ATIVO' CHECK (status IN ('ATIVO','SUSPENSO','EXCLUIDO')),
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE publicacoes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    autor_id UUID NOT NULL REFERENCES usuarios(id),
    titulo VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL UNIQUE,
    resumo TEXT NOT NULL DEFAULT '',
    conteudo TEXT NOT NULL DEFAULT '',
    status VARCHAR(20) NOT NULL DEFAULT 'RASCUNHO' CHECK (status IN ('RASCUNHO','AGENDADA','PUBLICADA','ARQUIVADA','LIXEIRA')),
    publicado_em TIMESTAMPTZ,
    agendado_em TIMESTAMPTZ,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    excluido_em TIMESTAMPTZ
);
CREATE INDEX publicacoes_publicadas_idx ON publicacoes(publicado_em DESC) WHERE status = 'PUBLICADA' AND excluido_em IS NULL;
CREATE TABLE favoritos (
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    publicacao_id UUID NOT NULL REFERENCES publicacoes(id) ON DELETE CASCADE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, publicacao_id)
);
-- Nenhuma role de navegador recebe permissões de acesso ao banco.
REVOKE ALL ON usuarios, publicacoes, favoritos FROM PUBLIC;
