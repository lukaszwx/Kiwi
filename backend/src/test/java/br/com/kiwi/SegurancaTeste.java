package br.com.kiwi;

import br.com.kiwi.compartilhado.SaudeControlador;
import br.com.kiwi.seguranca.ConfiguracaoSeguranca;
import br.com.kiwi.seguranca.ConfiguracaoFirebase;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(value = SaudeControlador.class, excludeAutoConfiguration = UserDetailsServiceAutoConfiguration.class)
@Import({ConfiguracaoSeguranca.class, ConfiguracaoFirebase.class})
class SegurancaTeste {
    @Autowired MockMvc cliente;

    @Test void saudePodeSerConsultadaSemAutenticacao() throws Exception {
        cliente.perform(get("/api/v1/saude"))
            .andExpect(status().isOk())
            .andExpect(content().json("""
                {"sucesso":true,"dados":{"estado":"disponivel"}}
                """, JsonCompareMode.STRICT));
    }

    @ParameterizedTest
    @ValueSource(strings = {
        "/api/v1/admin/metricas", "/api/v1/admin/auditoria", "/api/v1/usuarios/me",
        "/api/v1/publicacoes", "/api/v1/colecoes",
        "/api/v1/arquivos", "/api/v1/radio/playlists",
        "/actuator/env", "/actuator/health", "/swagger-ui/index.html", "/rota-inexistente"
    })
    void rotasNaoLiberadasDevemSerBloqueadas(String rota) throws Exception {
        cliente.perform(get(rota))
            .andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {"POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"})
    void rotaDeSaudeNaoAceitaOutrosMetodos(String metodo) throws Exception {
        // Incluímos CSRF válido para provar que o bloqueio é de autorização,
        // e não um bloqueio acidental causado pelo filtro CSRF.
        cliente.perform(request(HttpMethod.valueOf(metodo), "/api/v1/saude").with(csrf()))
            .andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {"POST", "PUT", "PATCH", "DELETE"})
    void nemUsuarioAdminPodeAlterarDadosAntesDaAutenticacaoReal(String metodo) throws Exception {
        cliente.perform(request(HttpMethod.valueOf(metodo), "/api/v1/publicacoes")
                .with(user("teste").roles("ADMIN")).with(csrf())
                .contentType("application/json")
                .content("{\"titulo\":\"Teste\",\"papel\":\"ADMIN\"}"))
            .andExpect(status().isForbidden());
    }

    @Test void cabecalhosForjadosNaoLiberamAcessoAdministrativo() throws Exception {
        cliente.perform(get("/api/v1/admin/metricas")
                .header("Authorization", "Bearer token-falso")
                .header("X-User-Role", "ADMIN")
                .header("X-User-Id", "usuario-forjado"))
            .andExpect(status().isForbidden());
    }

    @Test void favoritosExigemTokenMesmoParaConsulta() throws Exception {
        cliente.perform(get("/api/v1/favoritos"))
                .andExpect(status().isUnauthorized());
    }

    @Test void identidadeDeTesteNaoContornaBloqueioDasRotasPrivadas() throws Exception {
        cliente.perform(get("/api/v1/usuarios/me").with(user("teste").roles("USUARIO")))
            .andExpect(status().isForbidden());
        cliente.perform(get("/api/v1/admin/metricas").with(user("teste").roles("ADMIN")))
            .andExpect(status().isForbidden());
    }

    @Test void respostaPublicaAdicionaCabecalhosDeProtecao() throws Exception {
        cliente.perform(get("/api/v1/saude"))
            .andExpect(header().string("X-Content-Type-Options", "nosniff"))
            .andExpect(header().string("X-Frame-Options", "DENY"));
    }
}
