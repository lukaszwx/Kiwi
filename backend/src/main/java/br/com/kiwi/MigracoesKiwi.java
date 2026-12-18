package br.com.kiwi;

import br.com.kiwi.seguranca.ConfiguracaoImplantacao;
import org.flywaydb.core.Flyway;

/** Comando de migracao: nao inicializa HTTP nem a identidade Firebase. */
public final class MigracoesKiwi {
    private MigracoesKiwi() {}

    public static void executar() {
        String url = exigir("BANCO_URL");
        ConfiguracaoImplantacao.exigirTlsBanco(url);
        migrar(url, exigir("BANCO_MIGRACAO_USUARIO"), exigir("BANCO_MIGRACAO_SENHA"));
    }

    // Reutiliza exatamente as mesmas migracoes versionadas ja executadas em desenvolvimento.
    static void migrar(String url, String usuario, String senha) {
        Flyway.configure()
            .dataSource(url, usuario, senha)
            .locations("classpath:db/migration")
            .cleanDisabled(true)
            .load()
            .migrate();
    }

    private static String exigir(String nome) {
        String valor = System.getenv(nome);
        if (valor == null || valor.isBlank()) throw new IllegalStateException("Configuracao obrigatoria ausente: " + nome);
        return valor;
    }
}
