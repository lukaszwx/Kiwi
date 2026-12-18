-- Rode como proprietario/migrador depois de Flyway, no banco dedicado a Kiwi.
-- A role kiwi_runtime deve ser criada separadamente, com senha forte no provedor, sem herdar neon_superuser.
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM kiwi_runtime;
GRANT USAGE ON SCHEMA public TO kiwi_runtime;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM kiwi_runtime;

-- O runtime nao pode modificar o papel nem o estado das contas.
GRANT SELECT (id, firebase_uid, nome, email, papel, status, atualizado_em) ON public.usuarios TO kiwi_runtime;
GRANT INSERT (firebase_uid, nome, email) ON public.usuarios TO kiwi_runtime;
GRANT UPDATE (nome, email, atualizado_em) ON public.usuarios TO kiwi_runtime;

GRANT SELECT, INSERT, DELETE ON public.favoritos_universos TO kiwi_runtime;
GRANT INSERT (uid_firebase, usuario_id, acao, recurso, resultado, detalhe) ON public.auditoria_seguranca TO kiwi_runtime;
GRANT SELECT ON public.flyway_schema_history TO kiwi_runtime;
-- Nenhuma concessao de administracao ou escrita em publicacoes ainda inativas.

-- A role pode inserir/ler/excluir capsulas, mas nunca editar seu prazo de abertura.
GRANT SELECT, INSERT, DELETE ON public.capsulas_tempo TO kiwi_runtime;
