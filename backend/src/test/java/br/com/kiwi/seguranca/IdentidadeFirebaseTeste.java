package br.com.kiwi.seguranca;

import br.com.kiwi.compartilhado.SaudeControlador;
import br.com.kiwi.identidade.IdentidadeControlador;
import com.nimbusds.jose.JOSEObjectType;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.PlainJWT;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest({IdentidadeControlador.class, SaudeControlador.class})
@Import({ConfiguracaoSeguranca.class, IdentidadeFirebaseTeste.ChavesDeTeste.class})
class IdentidadeFirebaseTeste {

    private static final String PROJETO = "kiwi-testes";
    private static final RSAKey CHAVE = gerarChave("chave-kiwi");
    private static final RSAKey CHAVE_FORJADA = gerarChave("chave-kiwi");
    private static final HttpServer SERVIDOR = iniciarServidorDeChaves();
    @Autowired MockMvc cliente;

    private static RSAKey gerarChave(String id) {
        try { return new RSAKeyGenerator(2048).keyID(id).generate(); }
        catch (Exception erro) { throw new IllegalStateException(erro); }
    }

    private static HttpServer iniciarServidorDeChaves() {
        try {
            var servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            servidor.createContext("/jwks", requisicao -> {
                byte[] conteudo = new JWKSet(CHAVE.toPublicJWK()).toString().getBytes(StandardCharsets.UTF_8);
                requisicao.getResponseHeaders().set("Content-Type", "application/json");
                requisicao.sendResponseHeaders(200, conteudo.length);
                try (var corpo = requisicao.getResponseBody()) { corpo.write(conteudo); }
            });
            servidor.start();
            return servidor;
        } catch (Exception erro) { throw new IllegalStateException(erro); }
    }

    @TestConfiguration
    static class ChavesDeTeste {
        @Bean JwtDecoder decodificador() {
            return ConfiguracaoFirebase.criarDecodificador(PROJETO,
                "http://127.0.0.1:" + SERVIDOR.getAddress().getPort() + "/jwks");
        }
    }

    @AfterAll static void encerrar() { SERVIDOR.stop(0); }

    private static JWTClaimsSet.Builder dadosValidos() {
        Instant agora = Instant.now();
        return new JWTClaimsSet.Builder()
            .issuer("https://securetoken.google.com/" + PROJETO)
            .audience(PROJETO)
            .subject("uid-autentico")
            .issueTime(Date.from(agora.minusSeconds(10)))
            .expirationTime(Date.from(agora.plusSeconds(300)))
            .claim("auth_time", agora.minusSeconds(30).getEpochSecond())
            .claim("firebase", Map.of("sign_in_provider", "password"))
            .claim("email_verified", true);
    }

    private static String assinar(JWTClaimsSet dados, RSAKey chave, String kid) throws Exception {
        var cabecalho = new JWSHeader.Builder(JWSAlgorithm.RS256).type(JOSEObjectType.JWT);
        if (kid != null) cabecalho.keyID(kid);
        SignedJWT token = new SignedJWT(cabecalho.build(), dados);
        token.sign(new RSASSASigner(chave));
        return token.serialize();
    }

    private static String token(Consumer<JWTClaimsSet.Builder> alteracao) throws Exception {
        var dados = dadosValidos();
        alteracao.accept(dados);
        return assinar(dados.build(), CHAVE, CHAVE.getKeyID());
    }

    private void rejeitar(String token) throws Exception {
        cliente.perform(get("/api/v1/identidade").header("Authorization", "Bearer " + token))
            .andExpect(status().isUnauthorized());
    }

    @Test void identidadeValidaRetornaSomenteUidEEstadoDeVerificacao() throws Exception {
        cliente.perform(get("/api/v1/identidade?uid=forjado")
                .header("Authorization", "Bearer " + token(dados -> dados.claim("admin", true)))
                .header("X-User-Id", "forjado").header("X-User-Role", "ADMIN"))
            .andExpect(status().isOk())
            .andExpect(header().string("Cache-Control", "no-store"))
            .andExpect(jsonPath("$.dados.uid").value("uid-autentico"))
            .andExpect(jsonPath("$.dados.emailVerificado").value(true))
            .andExpect(jsonPath("$.dados.admin").doesNotExist())
            .andExpect(jsonPath("$.dados.email").doesNotExist());
    }

    @Test void identificaContaDeEmailAindaNaoVerificadaSemConcederPermissoes() throws Exception {
        cliente.perform(get("/api/v1/identidade").header("Authorization",
                "Bearer " + token(dados -> dados.claim("email_verified", false))))
            .andExpect(status().isOk()).andExpect(jsonPath("$.dados.emailVerificado").value(false));
    }

    @Test void aceitaIdentidadeGoogleValida() throws Exception {
        cliente.perform(get("/api/v1/identidade").header("Authorization",
                "Bearer " + token(dados -> dados.claim("firebase", Map.of("sign_in_provider", "google.com")))))
            .andExpect(status().isOk());
    }

    @Test void semTokenNaoTemIdentidade() throws Exception {
        cliente.perform(get("/api/v1/identidade")).andExpect(status().isUnauthorized());
    }

    @Test void tokenEmQueryOuCookieNaoEAutenticacao() throws Exception {
        String token = token(dados -> {});
        cliente.perform(get("/api/v1/identidade").param("access_token", token)
                .cookie(new Cookie("access_token", token)))
            .andExpect(status().isUnauthorized());
    }

    @Test void usuarioDeSessaoNaoPodeSePassarPorIdentidadeFirebase() throws Exception {
        cliente.perform(get("/api/v1/identidade").with(user("teste").roles("ADMIN")))
            .andExpect(status().isForbidden());
    }

    @Test void assinaturaRSAForjadaERejeitada() throws Exception {
        rejeitar(assinar(dadosValidos().build(), CHAVE_FORJADA, CHAVE.getKeyID()));
    }

    @Test void algoritmoNoneERejeitado() throws Exception {
        rejeitar(new PlainJWT(dadosValidos().build()).serialize());
    }

    @Test void algoritmoSimetricoERejeitado() throws Exception {
        var token = new SignedJWT(new JWSHeader.Builder(JWSAlgorithm.HS256).keyID(CHAVE.getKeyID()).build(),
            dadosValidos().build());
        token.sign(new MACSigner(new byte[32]));
        rejeitar(token.serialize());
    }

    @Test void chaveDesconhecidaERejeitada() throws Exception {
        rejeitar(assinar(dadosValidos().build(), CHAVE, "desconhecida"));
    }

    @Test void semKidERejeitado() throws Exception {
        rejeitar(assinar(dadosValidos().build(), CHAVE, null));
    }

    @Test void tokenMalformadoERejeitado() throws Exception { rejeitar("token-falso"); }
    @Test void projetoDiferenteERejeitado() throws Exception { rejeitar(token(d -> d.audience("outro-projeto"))); }
    @Test void audienciaMultiplaERejeitada() throws Exception { rejeitar(token(d -> d.audience(List.of(PROJETO, "outro")))); }
    @Test void emissorIncorretoERejeitado() throws Exception { rejeitar(token(d -> d.issuer("https://example.invalid"))); }
    @Test void expiradoERejeitado() throws Exception { rejeitar(token(d -> d.expirationTime(Date.from(Instant.now().minusSeconds(1))))); }
    @Test void semExpiracaoERejeitado() throws Exception { rejeitar(token(d -> d.expirationTime(null))); }
    @Test void emissaoFuturaERejeitada() throws Exception { rejeitar(token(d -> d.issueTime(Date.from(Instant.now().plusSeconds(60))))); }
    @Test void semEmissaoERejeitado() throws Exception { rejeitar(token(d -> d.issueTime(null))); }
    @Test void naoValidoAindaERejeitado() throws Exception { rejeitar(token(d -> d.notBeforeTime(Date.from(Instant.now().plusSeconds(60))))); }
    @Test void semUidERejeitado() throws Exception { rejeitar(token(d -> d.subject(null))); }
    @Test void uidVazioERejeitado() throws Exception { rejeitar(token(d -> d.subject(" "))); }
    @Test void uidLongoERejeitado() throws Exception { rejeitar(token(d -> d.subject("a".repeat(129)))); }
    @Test void autenticacaoFuturaERejeitada() throws Exception { rejeitar(token(d -> d.claim("auth_time", Instant.now().plusSeconds(60).getEpochSecond()))); }
    @Test void semTempoDeAutenticacaoERejeitado() throws Exception { rejeitar(token(d -> d.claim("auth_time", null))); }
    @Test void tempoDeAutenticacaoTextoERejeitado() throws Exception { rejeitar(token(d -> d.claim("auth_time", "1234567890"))); }
    @Test void tempoDeAutenticacaoPosteriorAEmissaoERejeitado() throws Exception { rejeitar(token(d -> d.claim("auth_time", Instant.now().minusSeconds(1).getEpochSecond()))); }
    @Test void provedorDesconhecidoERejeitado() throws Exception { rejeitar(token(d -> d.claim("firebase", Map.of("sign_in_provider", "anonymous")))); }
    @Test void tenantNaoConfiguradoERejeitado() throws Exception { rejeitar(token(d -> d.claim("firebase", Map.of("sign_in_provider", "password", "tenant", "outro")))); }
    @Test void emailVerificadoComoTextoERejeitado() throws Exception { rejeitar(token(d -> d.claim("email_verified", "true"))); }

    @ParameterizedTest
    @ValueSource(strings = {"/api/v1/usuarios/me", "/api/v1/admin/metricas", "/api/v1/publicacoes", "/actuator/env"})
    void tokenValidoNaoLiberaOutrasRotas(String rota) throws Exception {
        cliente.perform(get(rota).header("Authorization", "Bearer " + token(d -> d.claim("admin", true))))
            .andExpect(status().isForbidden());
    }

    @Test void identidadeNaoAceitaEscrita() throws Exception {
        cliente.perform(post("/api/v1/identidade").header("Authorization", "Bearer " + token(d -> {})))
            .andExpect(status().isForbidden());
    }

    @Test void configuracaoAusenteFalhaFechada() {
        var decoder = new ConfiguracaoFirebase().decodificadorFirebase("", false, "");
        assertThrows(org.springframework.security.oauth2.jwt.JwtException.class, () -> decoder.decode("token"));
    }
}
