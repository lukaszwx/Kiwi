package br.com.kiwi.seguranca;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequestWrapper;
import java.io.ByteArrayInputStream;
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
        if (!caminho.startsWith("/api/v1/favoritos") && !caminho.startsWith("/api/v1/capsulas")) {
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
        if ("/api/v1/capsulas".equals(caminho) && "POST".equalsIgnoreCase(requisicao.getMethod())) {
            // Limita também corpos enviados sem Content-Length, antes da desserialização JSON.
            final int limiteCorpo = 32768;
            if (requisicao.getContentLengthLong() > limiteCorpo) {
                corpoExcedido(resposta);
                return;
            }
            byte[] bytes = requisicao.getInputStream().readNBytes(limiteCorpo + 1);
            if (bytes.length > limiteCorpo) {
                corpoExcedido(resposta);
                return;
            }
            var copia = new HttpServletRequestWrapper(requisicao) {
                private final ByteArrayInputStream entrada = new ByteArrayInputStream(bytes);
                @Override public ServletInputStream getInputStream() {
                    return new ServletInputStream() {
                        @Override public int read() { return entrada.read(); }
                        @Override public int read(byte[] b, int off, int len) { return entrada.read(b, off, len); }
                        @Override public boolean isFinished() { return entrada.available() == 0; }
                        @Override public boolean isReady() { return true; }
                        @Override public void setReadListener(ReadListener ouvinte) { throw new UnsupportedOperationException("Leitura sincrona"); }
                    };
                }
            };
            cadeia.doFilter(copia, resposta);
            return;
        }
        cadeia.doFilter(requisicao, resposta);
    }

    private static void corpoExcedido(HttpServletResponse resposta) throws IOException {
        resposta.setStatus(413);
        resposta.setContentType("application/json");
        resposta.getWriter().write("{\"sucesso\":false,\"codigo\":\"CORPO_MUITO_GRANDE\"}");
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
