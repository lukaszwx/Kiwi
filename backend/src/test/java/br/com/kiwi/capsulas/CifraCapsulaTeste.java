package br.com.kiwi.capsulas;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class CifraCapsulaTeste {
    @Test void cifraUsaNonceNovoERecusaTrocaDeContexto() {
        var cifra = new CifraCapsula(Base64.getEncoder().encodeToString(new byte[32]));
        byte[] texto = "memoria privada".getBytes(StandardCharsets.UTF_8);
        var a = cifra.cifrar(texto, "contaA:id");
        var b = cifra.cifrar(texto, "contaA:id");
        assertFalse(java.util.Arrays.equals(a,b));
        assertArrayEquals(texto, cifra.decifrar(a, "contaA:id"));
        assertThrows(IllegalStateException.class, () -> cifra.decifrar(a, "contaB:id"));
        a[a.length-1] ^= 1;
        assertThrows(IllegalStateException.class, () -> cifra.decifrar(a, "contaA:id"));
    }

    @Test void chaveAusenteDesabilitaCifraEChaveInvalidaFalha() {
        assertFalse(new CifraCapsula("").habilitada());
        assertThrows(IllegalStateException.class, () -> new CifraCapsula("abc"));
    }
}
