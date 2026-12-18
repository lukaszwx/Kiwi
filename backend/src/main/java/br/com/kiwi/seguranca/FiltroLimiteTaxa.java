package br.com.kiwi.seguranca;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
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
        Balde balde = baldes.computeIfAbsent(chave, ignorado -> new Balde(limite));
        synchronized (balde) {
            balde.removerExpirados();
            if (balde.quantidade >= limite) {
                resposta.setStatus(429);
                resposta.setHeader("Retry-After", "60");
                resposta.setContentType("application/json");
                resposta.getWriter().write("{\"sucesso\":false,\"codigo\":\"MUITAS_REQUISICOES\",\"mensagem\":\"Limite temporario excedido.\"}");
                return;
            }
            balde.quantidade++;
        }
        cadeia.doFilter(requisicao, resposta);
    }

    private static final class Balde {
        private Instant expiraEm;
        private int quantidade;
        private Balde(int ignorado) {
            expiraEm = Instant.now().plusSeconds(60);
        }
        private void removerExpirados() {
            if (Instant.now().isAfter(expiraEm)) {
                quantidade = 0;
                expiraEm = Instant.now().plusSeconds(60);
            }
        }
    }
}
