package br.com.kiwi;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Ponto de entrada do backend. O navegador nunca se conecta diretamente ao PostgreSQL. */
@SpringBootApplication
public class KiwiAplicacao {
    public static void main(String[] argumentos) {
        SpringApplication.run(KiwiAplicacao.class, argumentos);
    }
}
