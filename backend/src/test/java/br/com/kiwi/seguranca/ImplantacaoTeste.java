package br.com.kiwi.seguranca;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ImplantacaoTeste {
    private static final String URL = "jdbc:postgresql://db.exemplo.test/kiwi?sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory";
    private static final String ORIGEM = "https://kiwi-seven-mu.vercel.app";

    @Test void configuracaoDeProducaoExigeVariaveis() {
        var configuracao = new ConfiguracaoImplantacao("", "", "", "", "", true, false);
        assertThrows(IllegalStateException.class, configuracao::afterPropertiesSet);
    }

    @Test void configuracaoDeProducaoRejeitaTlsSemVerificarCertificado() {
        for (String url : new String[]{
            "jdbc:postgresql://db.exemplo.test/kiwi",
            "jdbc:postgresql://db.exemplo.test/kiwi?sslmode=require",
            URL + "&sslmode=disable",
            URL + "&sslfactory=org.postgresql.ssl.NonValidatingFactory",
            "jdbc:postgresql://db.exemplo.test/kiwi?sslmode=verify-full&sslfactory=org.postgresql.ssl.NonValidatingFactory"
        }) {
            var configuracao = new ConfiguracaoImplantacao(url, "kiwi_runtime", "senha-teste", "kiwi-teste", ORIGEM, true, false);
            assertThrows(IllegalStateException.class, configuracao::afterPropertiesSet);
        }
    }

    @Test void configuracaoDeProducaoExigeOrigemHttpsExata() {
        for (String origem : new String[]{"http://localhost:3000", ORIGEM + "/rota", ORIGEM + "?origem=outra", "https://*.vercel.app"}) {
            var configuracao = new ConfiguracaoImplantacao(URL, "kiwi_runtime", "senha-teste", "kiwi-teste", origem, true, false);
            assertThrows(IllegalStateException.class, configuracao::afterPropertiesSet);
        }
    }

    @Test void configuracaoDeProducaoExigeRevogacaoESeparaMigracoes() {
        var semRevogacao = new ConfiguracaoImplantacao(URL, "kiwi_runtime", "senha-teste", "kiwi-teste", ORIGEM, false, false);
        var comFlyway = new ConfiguracaoImplantacao(URL, "kiwi_runtime", "senha-teste", "kiwi-teste", ORIGEM, true, true);
        assertThrows(IllegalStateException.class, semRevogacao::afterPropertiesSet);
        assertThrows(IllegalStateException.class, comFlyway::afterPropertiesSet);
    }

    @Test void configuracaoDeProducaoValida() {
        new ConfiguracaoImplantacao(URL, "kiwi_runtime", "senha-teste", "kiwi-teste", ORIGEM, true, false).afterPropertiesSet();
    }

    @Test void credencialFirebaseInvalidaNaoVazaEmExcecao() {
        String credencialFicticia = "SEGREDO-FICTICIO-INVALIDO";
        var erro = assertThrows(IllegalStateException.class,
            () -> new ConfiguracaoFirebase().decodificadorFirebase("kiwi-teste", true, credencialFicticia));
        assertFalse(erro.getMessage().contains(credencialFicticia));
        assertNull(erro.getCause());
    }
}
