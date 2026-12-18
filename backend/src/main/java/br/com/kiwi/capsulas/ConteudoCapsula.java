package br.com.kiwi.capsulas;

import java.util.List;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ConteudoCapsula(
    @NotNull @Size(min = 3, max = 3) List<@NotBlank @Size(max = 160) String> musicas,
    @NotBlank @Size(max = 1200) String mensagem,
    @NotBlank @Size(max = 1200) String memoria,
    @NotBlank @Size(max = 1200) String expectativa
) {}
