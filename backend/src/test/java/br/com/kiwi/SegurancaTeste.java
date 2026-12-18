package br.com.kiwi;

import br.com.kiwi.compartilhado.SaudeControlador;
import br.com.kiwi.seguranca.ConfiguracaoSeguranca;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(SaudeControlador.class)
@Import(ConfiguracaoSeguranca.class)
class SegurancaTeste {
    @Autowired MockMvc cliente;

    @Test void saudePodeSerConsultadaSemAutenticacao() throws Exception {
        cliente.perform(get("/api/v1/saude"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.sucesso").value(true));
    }

    @Test void rotasNaoLiberadasDevemSerBloqueadas() throws Exception {
        cliente.perform(get("/api/v1/admin/metricas"))
            .andExpect(status().isForbidden());
    }
}
