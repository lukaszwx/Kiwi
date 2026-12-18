package br.com.kiwi.capsulas;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** AES-256-GCM com nonce aleatorio e vinculacao ao UID e ID da capsula. */
@Component
public class CifraCapsula {
    private static final int NONCE_BYTES = 12;
    private final SecretKeySpec chave;
    private final SecureRandom aleatorio = new SecureRandom();

    public CifraCapsula(@Value("${KIWI_CAPSULA_CHAVE:}") String configuracao) {
        if (configuracao == null || configuracao.isBlank()) {
            chave = null;
            return;
        }
        try {
            byte[] bytes = Base64.getDecoder().decode(configuracao);
            if (bytes.length != 32) throw new IllegalArgumentException();
            chave = new SecretKeySpec(bytes, "AES");
        } catch (IllegalArgumentException falha) {
            throw new IllegalStateException("Chave de capsulas invalida; esperado Base64 de 32 bytes");
        }
    }

    public boolean habilitada() { return chave != null; }

    public byte[] cifrar(byte[] conteudo, String contexto) {
        if (!habilitada()) throw new IllegalStateException("Capsulas indisponiveis");
        byte[] nonce = new byte[NONCE_BYTES];
        aleatorio.nextBytes(nonce);
        byte[] cifrado = executar(Cipher.ENCRYPT_MODE, nonce, conteudo, contexto);
        return ByteBuffer.allocate(nonce.length + cifrado.length).put(nonce).put(cifrado).array();
    }

    public byte[] decifrar(byte[] dados, String contexto) {
        if (!habilitada() || dados.length < NONCE_BYTES + 16) throw new IllegalStateException("Capsula indisponivel");
        ByteBuffer buffer = ByteBuffer.wrap(dados);
        byte[] nonce = new byte[NONCE_BYTES];
        buffer.get(nonce);
        byte[] cifrado = new byte[buffer.remaining()];
        buffer.get(cifrado);
        return executar(Cipher.DECRYPT_MODE, nonce, cifrado, contexto);
    }

    private byte[] executar(int modo, byte[] nonce, byte[] conteudo, String contexto) {
        try {
            Cipher cifra = Cipher.getInstance("AES/GCM/NoPadding");
            cifra.init(modo, chave, new GCMParameterSpec(128, nonce));
            cifra.updateAAD(contexto.getBytes(StandardCharsets.UTF_8));
            return cifra.doFinal(conteudo);
        } catch (GeneralSecurityException falha) {
            // Nunca exponha memórias, chave, ciphertext ou causas criptográficas.
            throw new IllegalStateException("Nao foi possivel processar a capsula");
        }
    }
}
