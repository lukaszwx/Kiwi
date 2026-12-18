package br.com.kiwi.seguranca;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

@Component
@Profile("producao")
public class ConfiguracaoImplantacao implements InitializingBean {

    private final String bancoUrl;
    private final String bancoUsuario;
    private final String bancoSenha;
    private final String firebaseProjeto;
    private final String frontendOrigem;

    public ConfiguracaoImplantacao(
        @Value("${BANCO_URL:}") String bancoUrl,
        @Value("${BANCO_USUARIO:}") String bancoUsuario,
        @Value("${BANCO_SENHA:}") String bancoSenha,
        @Value("${FIREBASE_PROJETO_ID:}") String firebaseProjeto,
        @Value("${KIWI_FRONTEND_ORIGEM:}") String frontendOrigem
    ) {
        this.bancoUrl = bancoUrl;
        this.bancoUsuario = bancoUsuario;
        this.bancoSenha = bancoSenha;
        this.firebaseProjeto = firebaseProjeto;
        this.frontendOrigem = frontendOrigem;
    }

    @Override
    public void afterPropertiesSet() {
        exigir(bancoUrl, "BANCO_URL");
        exigir(bancoUsuario, "BANCO_USUARIO");
        exigir(bancoSenha, "BANCO_SENHA");
        exigir(firebaseProjeto, "FIREBASE_PROJETO_ID");
        exigir(frontendOrigem, "KIWI_FRONTEND_ORIGEM");
        if (!bancoUrl.startsWith("jdbc:postgresql:")
            || !(bancoUrl.contains("sslmode=require") || bancoUrl.contains("ssl=true"))) {
            throw new IllegalStateException("BANCO_URL deve exigir TLS (sslmode=require ou ssl=true)");
        }
        if (!frontendOrigem.startsWith("https://")) {
            throw new IllegalStateException("KIWI_FRONTEND_ORIGEM deve usar HTTPS");
        }
    }

    private void exigir(String valor, String nome) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalStateException("Configuracao obrigatoria ausente: " + nome);
        }
    }
}
