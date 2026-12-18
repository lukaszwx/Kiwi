package br.com.kiwi.seguranca;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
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
    private final boolean verificacaoRevogacao;
    private final boolean flywayAtivo;

    public ConfiguracaoImplantacao(
        @Value("${BANCO_URL:}") String bancoUrl,
        @Value("${BANCO_USUARIO:}") String bancoUsuario,
        @Value("${BANCO_SENHA:}") String bancoSenha,
        @Value("${FIREBASE_PROJETO_ID:}") String firebaseProjeto,
        @Value("${KIWI_FRONTEND_ORIGEM:}") String frontendOrigem,
        @Value("${kiwi.firebase.admin-verificacao-habilitada:false}") boolean verificacaoRevogacao,
        @Value("${spring.flyway.enabled:true}") boolean flywayAtivo
    ) {
        this.bancoUrl = bancoUrl;
        this.bancoUsuario = bancoUsuario;
        this.bancoSenha = bancoSenha;
        this.firebaseProjeto = firebaseProjeto;
        this.frontendOrigem = frontendOrigem;
        this.verificacaoRevogacao = verificacaoRevogacao;
        this.flywayAtivo = flywayAtivo;
    }

    @Override
    public void afterPropertiesSet() {
        exigir(bancoUrl, "BANCO_URL");
        exigir(bancoUsuario, "BANCO_USUARIO");
        exigir(bancoSenha, "BANCO_SENHA");
        exigir(firebaseProjeto, "FIREBASE_PROJETO_ID");
        exigir(frontendOrigem, "KIWI_FRONTEND_ORIGEM");
        exigirTlsBanco(bancoUrl);
        try {
            URI origem = URI.create(frontendOrigem);
            if (!"https".equals(origem.getScheme()) || origem.getHost() == null
                || origem.getUserInfo() != null || origem.getQuery() != null || origem.getFragment() != null
                || !origem.getPath().isEmpty()) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException erro) {
            throw new IllegalStateException("KIWI_FRONTEND_ORIGEM deve ser uma origem HTTPS exata");
        }
        if (!verificacaoRevogacao) {
            throw new IllegalStateException("Producao exige FIREBASE_ADMIN_REVOGACAO=true");
        }
        if (flywayAtivo) {
            throw new IllegalStateException("Producao exige migracoes separadas do processo da API");
        }
    }

    // Uma URL de producao nao pode aceitar certificados arbitrarios nem repetir parametros TLS.
    // O truststore Java verifica a cadeia do certificado e verify-full confere o nome do servidor.
    public static void exigirTlsBanco(String url) {
        try {
            if (url == null || !url.startsWith("jdbc:postgresql://")) throw new IllegalArgumentException();
            URI uri = URI.create(url.substring("jdbc:".length()));
            if (uri.getHost() == null || uri.getUserInfo() != null || uri.getFragment() != null
                || uri.getPath() == null || uri.getPath().length() < 2 || uri.getRawQuery() == null) {
                throw new IllegalArgumentException();
            }
            Map<String, String> parametros = new HashMap<>();
            Set<String> permitidos = Set.of("sslmode", "sslfactory", "channelBinding", "connectTimeout", "socketTimeout");
            for (String parametro : uri.getRawQuery().split("&")) {
                String[] partes = parametro.split("=", 2);
                if (partes.length != 2 || !permitidos.contains(partes[0])
                    || parametros.putIfAbsent(partes[0], partes[1]) != null) {
                    throw new IllegalArgumentException();
                }
            }
            if (!"verify-full".equals(parametros.get("sslmode"))
                || !"org.postgresql.ssl.DefaultJavaSSLFactory".equals(parametros.get("sslfactory"))) {
                throw new IllegalArgumentException();
            }
        } catch (IllegalArgumentException erro) {
            // Não incluir a URL recebida: ela pode conter credenciais configuradas indevidamente.
            throw new IllegalStateException("BANCO_URL exige sslmode=verify-full e o truststore Java");
        }
    }

    private void exigir(String valor, String nome) {
        if (valor == null || valor.isBlank()) {
            throw new IllegalStateException("Configuracao obrigatoria ausente: " + nome);
        }
    }
}
