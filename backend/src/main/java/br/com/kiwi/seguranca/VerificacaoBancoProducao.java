package br.com.kiwi.seguranca;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Impede a inicializacao publica antes das migracoes ou com uma role administrativa. */
@Component
@Profile("producao")
public class VerificacaoBancoProducao implements InitializingBean {
    private final JdbcTemplate consultas;

    public VerificacaoBancoProducao(JdbcTemplate consultas) {
        this.consultas = consultas;
    }

    @Override
    public void afterPropertiesSet() {
        Boolean privilegiado = consultas.queryForObject("""
            SELECT rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls
                OR has_schema_privilege(current_user, 'public', 'CREATE')
                OR has_database_privilege(current_user, current_database(), 'CREATE')
                OR EXISTS (SELECT 1 FROM pg_roles
                    WHERE rolname = 'neon_superuser' AND pg_has_role(current_user, oid, 'MEMBER'))
                OR EXISTS (SELECT 1 FROM pg_tables
                    WHERE schemaname = 'public'
                    AND tablename IN ('usuarios', 'publicacoes', 'favoritos', 'favoritos_universos', 'auditoria_seguranca', 'capsulas_tempo', 'flyway_schema_history')
                    AND pg_has_role(current_user, tableowner, 'USAGE'))
            FROM pg_roles WHERE rolname = current_user
            """, Boolean.class);
        if (!Boolean.FALSE.equals(privilegiado)) {
            throw new IllegalStateException("A API deve usar uma role de runtime sem privilegios administrativos");
        }
        Integer migracoes = consultas.queryForObject("""
            SELECT COUNT(DISTINCT version) FROM public.flyway_schema_history
            WHERE success AND version IN ('1', '2', '3', '4')
            """, Integer.class);
        if (!Integer.valueOf(4).equals(migracoes)) {
            throw new IllegalStateException("Execute as migracoes V1, V2, V3 e V4 antes da API");
        }
    }
}
