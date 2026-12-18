package br.com.kiwi.seguranca;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class ConfiguracaoSeguranca {

    @Bean
    SecurityFilterChain cadeiaDeSeguranca(HttpSecurity http) throws Exception {
        // Nesta fundação, só a rota de saúde é pública.
        // A integração futura do Firebase deverá verificar assinatura, expiração e emissor
        // do token no servidor antes de liberar qualquer operação privada.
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
