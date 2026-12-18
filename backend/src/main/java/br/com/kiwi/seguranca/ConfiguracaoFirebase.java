package br.com.kiwi.seguranca;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.web.client.RestTemplate;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.auth.oauth2.ServiceAccountCredentials;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseAuthException;
import java.io.IOException;

@Configuration
public class ConfiguracaoFirebase {

    // Endereço oficial publicado no documento OpenID do Firebase Secure Token.
    // Nunca usamos jku/x5u, emissor ou URL fornecidos por um token recebido.
    private static final String CHAVES_PUBLICAS =
        "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";
    private static final Set<String> PROVEDORES_PERMITIDOS = Set.of("password", "google.com");

    @Bean
    JwtDecoder decodificadorFirebase(
        @Value("${kiwi.firebase.projeto-id:}") String projeto,
        @Value("${kiwi.firebase.admin-verificacao-habilitada:false}") boolean verificacaoAdministrativa,
        @Value("${FIREBASE_ADMIN_CREDENCIAL_JSON:}") String credencialJson
    ) {
        if (projeto == null || projeto.isBlank()) {
            // Sem configuração, a autenticação falha fechada; o health check segue disponível.
            return token -> { throw new BadJwtException("Autenticacao indisponivel"); };
        }
        if (!projeto.matches("[a-z0-9][a-z0-9-]{4,62}")) {
            throw new IllegalArgumentException("Identificador Firebase invalido");
        }

        var decodificador = criarDecodificador(projeto, CHAVES_PUBLICAS);
        if (!verificacaoAdministrativa) return decodificador;
        inicializarFirebaseAdministrativo(projeto, credencialJson);
        return token -> {
            try {
                FirebaseAuth.getInstance().verifyIdToken(token, true);
            } catch (FirebaseAuthException erro) {
                throw new BadJwtException("Token revogado ou conta indisponivel", erro);
            }
            return decodificador.decode(token);
        };
    }

    private void inicializarFirebaseAdministrativo(String projeto, String credencialJson) {
        if (!FirebaseApp.getApps().isEmpty()) return;
        try {
            // ADC continua preferivel quando disponibilizado pelo provedor. Em Railway, a credencial pode vir de uma variável protegida.
            GoogleCredentials credenciais;
            if (credencialJson == null || credencialJson.isBlank()) {
                credenciais = GoogleCredentials.getApplicationDefault();
            } else {
                var conta = ServiceAccountCredentials.fromStream(new ByteArrayInputStream(credencialJson.getBytes(StandardCharsets.UTF_8)));
                if (!projeto.equals(conta.getProjectId())) throw new IOException("Projeto da credencial divergente");
                credenciais = conta;
            }
            var opcoes = FirebaseOptions.builder()
                .setCredentials(credenciais)
                .setProjectId(projeto)
                .build();
            FirebaseApp.initializeApp(opcoes);
        } catch (IOException | IllegalArgumentException erro) {
            // Nunca exponha o conteudo da credencial em logs ou excecoes.
            throw new IllegalStateException(
                "Credencial administrativa Firebase indisponivel ou invalida; autenticacao privada foi negada");
        }
    }

    // Método interno reaproveitado nos testes com uma chave RSA gerada localmente.
    static NimbusJwtDecoder criarDecodificador(String projeto, String urlChaves) {
        var fabrica = new SimpleClientHttpRequestFactory();
        fabrica.setConnectTimeout(Duration.ofSeconds(3));
        fabrica.setReadTimeout(Duration.ofSeconds(5));
        var decodificador = NimbusJwtDecoder.withJwkSetUri(urlChaves)
            .jwsAlgorithm(SignatureAlgorithm.RS256)
            .restOperations(new RestTemplate(fabrica))
            .build();
        decodificador.setJwtValidator(validador(projeto));
        return decodificador;
    }

    // Além da assinatura, validamos os dados exigidos para um ID token da Kiwi.
    // Expiração estrita: não acrescentamos uma janela de tolerância após o vencimento.
    public static OAuth2TokenValidator<Jwt> validador(String projeto) {
        return new DelegatingOAuth2TokenValidator<>(
            new JwtIssuerValidator("https://securetoken.google.com/" + projeto),
            new JwtTimestampValidator(Duration.ZERO),
            token -> {
                Instant agora = Instant.now();
                Object chave = token.getHeaders().get("kid");
                String uid = token.getSubject();
                Instant emissao = token.getIssuedAt();
                Instant expiracao = token.getExpiresAt();
                Object autenticacao = token.getClaims().get("auth_time");
                Object firebase = token.getClaims().get("firebase");
                Object verificado = token.getClaims().get("email_verified");

                boolean valido = "RS256".equals(token.getHeaders().get("alg"))
                    && chave instanceof String kid && !kid.isBlank()
                    && List.of(projeto).equals(token.getAudience())
                    && uid != null && !uid.isBlank() && uid.length() <= 128
                    && emissao != null && !emissao.isAfter(agora)
                    && expiracao != null && expiracao.isAfter(agora) && expiracao.isAfter(emissao)
                    && tempoDeAutenticacaoValido(autenticacao, emissao, agora)
                    && firebase instanceof Map<?, ?> dados
                    && dados.get("sign_in_provider") instanceof String provedor
                    && PROVEDORES_PERMITIDOS.contains(provedor)
                    // Nenhuma identidade de um tenant inesperado é aceita.
                    && !dados.containsKey("tenant")
                    && (verificado == null || verificado instanceof Boolean);
                if (valido) return OAuth2TokenValidatorResult.success();
                return OAuth2TokenValidatorResult.failure(
                    new OAuth2Error("invalid_token", "Token de identidade invalido", null));
            }
        );
    }

    private static boolean tempoDeAutenticacaoValido(Object valor, Instant emissao, Instant agora) {
        if (emissao == null) return false;
        // O auth_time deve ser uma data Unix inteira, nunca uma string ou um decimal.
        if (!(valor instanceof Integer || valor instanceof Long)) return false;
        long segundos = ((Number) valor).longValue();
        try {
            Instant instante = Instant.ofEpochSecond(segundos);
            return segundos > 0 && !instante.isAfter(agora) && !instante.isAfter(emissao);
        } catch (RuntimeException erro) {
            return false;
        }
    }
}
