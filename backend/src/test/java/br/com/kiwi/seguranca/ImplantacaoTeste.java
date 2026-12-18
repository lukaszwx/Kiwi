package br.com.kiwi.seguranca;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ImplantacaoTeste {

    @Test void configuracaoDeProducaoExigeVariaveis() {
        var configuracao = new ConfiguracaoImplantacao(
            "", "", "", "", "");
        assertThrows(IllegalStateException.class, configuracao::afterPropertiesSet);
    }

    @Test void configuracaoDeProducaoExigeTlsEHttps() {
        var semTls = new ConfiguracaoImplantacao(
            "jdbc:postgresql://localhost/kiwi", "kiwi", "segredo",
            "kiwi-teste", "https://kiwi.vercel.app");
        assertThrows(IllegalStateException.class, semTls::afterPropertiesSet);

        var origemInsegura = new ConfiguracaoImplantacao(
            "jdbc:postgresql://localhost/kiwi?sslmode=require", "kiwi", "segredo",
            "kiwi-teste", "http://localhost:3000");
        assertThrows(IllegalStateException.class, origemInsegura::afterPropertiesSet);
    }

    @Test void configuracaoDeProducaoValida() {
        var configuracao = new ConfiguracaoImplantacao(
            "jdbc:postgresql://db.exemplo.test/kiwi?sslmode=require",
            "kiwi_runtime", "segredo", "kiwi-teste", "https://kiwi.vercel.app");
        configuracao.afterPropertiesSet();
    }
}
