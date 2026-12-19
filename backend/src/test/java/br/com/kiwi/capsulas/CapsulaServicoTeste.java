package br.com.kiwi.capsulas;

import br.com.kiwi.seguranca.AutorizacaoServico;
import br.com.kiwi.favoritos.FavoritoServico;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CapsulaServicoTeste {
    @Test void chaveAusenteFechaOperacoesPrivadasMasPermiteExcluir() {
        var consultas = mock(JdbcTemplate.class);
        var autorizacao = mock(AutorizacaoServico.class);
        var usuarios = mock(FavoritoServico.class);
        var servico = new CapsulaServico(consultas, autorizacao, usuarios, new CifraCapsula(""), new ObjectMapper());
        var conteudo = new ConteudoCapsula(List.of("a","b","c"), "mensagem", "memoria", "expectativa");
        var id = UUID.randomUUID();

        assertStatus503(() -> servico.listar("uid"));
        assertStatus503(() -> servico.selar("uid", "Nome", "email@exemplo.test", conteudo));
        assertStatus503(() -> servico.abrir("uid", id));

        when(consultas.update(
            org.mockito.ArgumentMatchers.contains("DELETE FROM capsulas_tempo"),
            org.mockito.ArgumentMatchers.eq(id),
            org.mockito.ArgumentMatchers.eq("uid")
        )).thenReturn(1);
        assertDoesNotThrow(() -> servico.excluir("uid", id));
    }

    private static void assertStatus503(Runnable operacao) {
        var erro = assertThrows(ResponseStatusException.class, operacao::run);
        assertEquals(503, erro.getStatusCode().value());
    }
}
