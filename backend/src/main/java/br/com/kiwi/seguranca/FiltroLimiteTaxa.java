package br.com.kiwi.seguranca;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class FiltroLimiteTaxa extends OncePerRequestFilter {

    private static final int LEITURA_POR_MINUTO = 60;
    private static final int ESCRITA_POR_MINUTO = 30;
    private final Map<String, Balde> baldes = new ConcurrentHashMap<>();
    private final AtomicLong proximaLimpeza = new AtomicLong();

    @Override
    protected void doFilterInternal(
        HttpServletRequest requisicao,
        HttpServletResponse resposta,
        FilterChain cadeia
    ) throws ServletException, IOException {
        String caminho = requisicao.getRequestURI();
        if (!caminho.startsWith("/api/v1/favoritos")) {
            cadeia.doFilter(requisicao, resposta);
            return;
        }
        Authentication autenticacao = SecurityContextHolder.getContext().getAuthentication();
        if (!(autenticacao instanceof JwtAuthenticationToken jwt)) {
            cadeia.doFilter(requisicao, resposta);
            return;
        }
        boolean escrita = !"GET".equalsIgnoreCase(requisicao.getMethod());
        int limite = escrita ? ESCRITA_POR_MINUTO : LEITURA_POR_MINUTO;
        String chave = jwt.getName() + ":" + (escrita ? "escrita" : "leitura");
        Instant agora = Instant.now();
        limparExpirados(agora);
        AtomicBoolean excedido = new AtomicBoolean(false);
        // A atualização é atômica por UID e tipo de operação.
        baldes.compute(chave, (ignorada, atual) -> {
            if (atual == null || !atual.expiraEm.isAfter(agora)) atual = new Balde(agora);
            if (atual.quantidade >= limite) excedido.set(true);
            else atual.quantidade++;
            return atual;
        });
        if (excedido.get()) {
            resposta.setStatus(429);
            resposta.setHeader("Retry-After", "60");
            resposta.setContentType("application/json");
            resposta.getWriter().write("{\"sucesso\":false,\"codigo\":\"MUITAS_REQUISICOES\",\"mensagem\":\"Limite temporario excedido.\"}");
            return;
        }
        cadeia.doFilter(requisicao, resposta);
    }

    // Descarta buckets ociosos para não acumular UIDs indefinidamente em memória.
    private void limparExpirados(Instant agora) {
        long segundos = agora.getEpochSecond();
        long proxima = proximaLimpeza.get();
        if (segundos < proxima || !proximaLimpeza.compareAndSet(proxima, segundos + 60)) return;
        for (String chave : baldes.keySet()) {
            baldes.computeIfPresent(chave, (ignorada, atual) ->
                atual.expiraEm.isAfter(agora) ? atual : null);
        }
    }

    private static final class Balde {
        private final Instant expiraEm;
        private int quantidade;
        private Balde(Instant agora) {
            expiraEm = agora.plusSeconds(60);
        }
    }
}
