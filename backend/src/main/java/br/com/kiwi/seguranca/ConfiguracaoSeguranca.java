package br.com.kiwi.seguranca;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.beans.factory.annotation.Value;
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
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class ConfiguracaoSeguranca {

    @Bean
    CorsConfigurationSource corsConfiguracao(
        @Value("${kiwi.frontend-origem:http://localhost:3000}") String origem
    ) {
        var configuracao = new CorsConfiguration();
        configuracao.setAllowedOrigins(List.of(origem));
        configuracao.setAllowedMethods(List.of("GET", "PUT", "DELETE", "OPTIONS"));
        configuracao.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        configuracao.setAllowCredentials(false);
        configuracao.setMaxAge(3600L);
        var fontes = new UrlBasedCorsConfigurationSource();
        fontes.registerCorsConfiguration("/api/v1/**", configuracao);
        return fontes;
    }

    @Bean
    @Order(1)
    SecurityFilterChain cadeiaDeFavoritos(
        HttpSecurity http,
        JwtDecoder decodificador,
        CorsConfigurationSource corsConfiguracao
    ) throws Exception {
        var conversor = new JwtAuthenticationConverter();
        conversor.setJwtGrantedAuthoritiesConverter(token -> List.of());
        return http
            .securityMatcher("/api/v1/favoritos", "/api/v1/favoritos/**")
            .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .logout(AbstractHttpConfigurer::disable)
            .requestCache(AbstractHttpConfigurer::disable)
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> cors.configurationSource(corsConfiguracao))
            .headers(cabecalhos -> cabecalhos
                .frameOptions(opcoes -> opcoes.deny())
                .contentTypeOptions(Customizer.withDefaults())
                .referrerPolicy(opcoes -> opcoes.policy(
                    org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .contentSecurityPolicy(opcoes -> opcoes.policyDirectives(
                    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"))
                .cacheControl(Customizer.withDefaults()))
            .headers(cabecalhos -> cabecalhos
                .frameOptions(opcoes -> opcoes.deny())
                .contentTypeOptions(Customizer.withDefaults())
                .referrerPolicy(opcoes -> opcoes.policy(
                    org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .contentSecurityPolicy(opcoes -> opcoes.policyDirectives(
                    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"))
                .cacheControl(Customizer.withDefaults()))
            .oauth2ResourceServer(servidor -> servidor.jwt(jwt -> jwt
                .decoder(decodificador)
                .jwtAuthenticationConverter(conversor)))
            .authorizeHttpRequests(regras -> regras
                .anyRequest().access((autenticacao, contexto) ->
                    new AuthorizationDecision(
                        autenticacao.get() instanceof JwtAuthenticationToken
                            && autenticacao.get().isAuthenticated())))
            .build();
    }

    @Bean
    @Order(2)
    SecurityFilterChain cadeiaDeIdentidade(
        HttpSecurity http,
        JwtDecoder decodificador,
        CorsConfigurationSource corsConfiguracao
    ) throws Exception {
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
            .cors(cors -> cors.configurationSource(corsConfiguracao))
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
    @Order(3)
    SecurityFilterChain cadeiaDeSeguranca(HttpSecurity http) throws Exception {
        // As demais rotas continuam bloqueadas, inclusive com um ID token legítimo.
        return http
            .sessionManagement(sessao -> sessao.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .httpBasic(AbstractHttpConfigurer::disable)
            .formLogin(AbstractHttpConfigurer::disable)
            .headers(cabecalhos -> cabecalhos
                .frameOptions(opcoes -> opcoes.deny())
                .contentTypeOptions(Customizer.withDefaults())
                .referrerPolicy(opcoes -> opcoes.policy(
                    org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .contentSecurityPolicy(opcoes -> opcoes.policyDirectives(
                    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'"))
                .cacheControl(Customizer.withDefaults()))
            .authorizeHttpRequests(regras -> regras
                .requestMatchers(HttpMethod.GET, "/api/v1/saude").permitAll()
                .anyRequest().denyAll())
            .build();
    }
}
