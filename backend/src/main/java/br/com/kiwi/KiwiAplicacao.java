package br.com.kiwi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;

/** Ponto de entrada do backend. O navegador nunca se conecta diretamente ao PostgreSQL. */
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class KiwiAplicacao {
    public static void main(String[] argumentos) {
        if (argumentos.length == 1 && "--migrar".equals(argumentos[0])) {
            MigracoesKiwi.executar();
            return;
        }
        SpringApplication.run(KiwiAplicacao.class, argumentos);
    }
}
