package br.com.kiwi.compartilhado;

import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProntidaoControlador {
    private final JdbcTemplate consultas;

    public ProntidaoControlador(JdbcTemplate consultas) {
        this.consultas = consultas;
    }

    @GetMapping("/api/v1/prontidao")
    public ResponseEntity<Map<String, Object>> consultar() {
        try {
            if (Integer.valueOf(1).equals(consultas.queryForObject("SELECT 1", Integer.class))) {
                return resposta(HttpStatus.OK, true);
            }
        } catch (DataAccessException erro) {
            // Sem detalhes internos da conexao no retorno publico.
        }
        return resposta(HttpStatus.SERVICE_UNAVAILABLE, false);
    }

    private ResponseEntity<Map<String, Object>> resposta(HttpStatus status, boolean disponivel) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore())
            .body(Map.of("sucesso", disponivel));
    }
}
