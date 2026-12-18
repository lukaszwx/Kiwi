package br.com.kiwi.identidade;

import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class IdentidadeControlador {

    @GetMapping("/api/v1/identidade")
    public ResponseEntity<Map<String, Object>> consultarIdentidade(@AuthenticationPrincipal Jwt identidade) {
        // O UID vem exclusivamente do token assinado. Não lemos ID, e-mail ou
        // papel enviados em cabeçalhos, query string ou formulário pelo navegador.
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .body(Map.of("sucesso", true, "dados", Map.of(
                "uid", identidade.getSubject(),
                "emailVerificado", Boolean.TRUE.equals(identidade.getClaims().get("email_verified"))
            )));
    }
}
