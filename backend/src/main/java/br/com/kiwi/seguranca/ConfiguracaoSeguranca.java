package br.com.kiwi.seguranca;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class ConfiguracaoSeguranca {

    @Bean
    @Order(1)
    SecurityFilterChain cadeiaDeIdentidade(HttpSecurity http, JwtDecoder decodificador) throws Exception {
        var conversor = new JwtAuthenticationConverter();
        // Nunca promovemos um usuário a administrador por claims ou escopos.
        conversor.setJwtGrantedAuthoritiesConverter(token -> List.of());
        return http
            .securityMatcher("/api/v1/identidade")
            .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable)
            .requestCache(AbstractHttpConfigurer::disable)
            // Apenas esta cadeia usa Bearer no cabeçalho, sem cookies de sessão.
            .csrf(AbstractHttpConfigurer::disable)
            .oauth2ResourceServer(servidor -> servidor.jwt(jwt -> jwt
                .decoder(decodificador)
                .jwtAuthenticationConverter(conversor)))
            .authorizeHttpRequests(regras -> regras
                .requestMatchers(HttpMethod.GET, "/api/v1/identidade")
                    .access((autenticacao, contexto) -> {
                        var identidade = autenticacao.get();
                        return new AuthorizationDecision(
                            identidade instanceof JwtAuthenticationToken && identidade.isAuthenticated());
                    })
                .anyRequest().denyAll())
            .build();
    }

    @Bean
    @Order(2)
    SecurityFilterChain cadeiaDeSeguranca(HttpSecurity http) throws Exception {
        // As demais rotas continuam bloqueadas, inclusive com um ID token legítimo.
        return http
            .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .authorizeHttpRequests(regras -> regras
                .requestMatchers(HttpMethod.GET, "/api/v1/saude").permitAll()
                .anyRequest().denyAll())
            .build();
    }
}
