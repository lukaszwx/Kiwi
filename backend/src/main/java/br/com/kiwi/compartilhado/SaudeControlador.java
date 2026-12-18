package br.com.kiwi.compartilhado;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.Map;

@RestController
public class SaudeControlador {
    // Não retornamos versão de infraestrutura, credenciais ou detalhes do banco.
    @GetMapping("/api/v1/saude")
    public Map<String, Object> consultarSaude() {
        return Map.of("sucesso", true, "dados", Map.of("estado", "disponivel"));
    }
}
