package br.com.kiwi.capsulas;

import br.com.kiwi.seguranca.AuditoriaServico;
import br.com.kiwi.seguranca.ContaNaoAtivaExcecao;
import jakarta.validation.Valid;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/capsulas")
public class CapsulaControlador {
    private final CapsulaServico servico;
    private final AuditoriaServico auditoria;

    public CapsulaControlador(CapsulaServico servico, AuditoriaServico auditoria) {
        this.servico = servico;
        this.auditoria = auditoria;
    }

    @GetMapping
    public ResponseEntity<Map<String, Object>> listar(@AuthenticationPrincipal Jwt identidade) {
        return resposta(servico.listar(identidade.getSubject()), HttpStatus.OK);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> selar(@AuthenticationPrincipal Jwt identidade, @Valid @RequestBody ConteudoCapsula conteudo) {
        var id = identidade.getSubject();
        var resumo = servico.selar(id, identidade.getClaimAsString("name"), identidade.getClaimAsString("email"), conteudo);
        auditoria.registrar(id, "SELAR_CAPSULA", "/api/v1/capsulas", "SUCESSO", null);
        return resposta(resumo, HttpStatus.CREATED);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Map<String, Object>> abrir(@AuthenticationPrincipal Jwt identidade, @PathVariable UUID id) {
        var aberta = servico.abrir(identidade.getSubject(), id);
        auditoria.registrar(identidade.getSubject(), "ABRIR_CAPSULA", "/api/v1/capsulas", "SUCESSO", null);
        return resposta(aberta, HttpStatus.OK);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> excluir(@AuthenticationPrincipal Jwt identidade, @PathVariable UUID id) {
        servico.excluir(identidade.getSubject(), id);
        auditoria.registrar(identidade.getSubject(), "EXCLUIR_CAPSULA", "/api/v1/capsulas", "SUCESSO", null);
        return resposta(Map.of("id", id), HttpStatus.OK);
    }

    // Evita que o resolvedor padrão registre valores privados rejeitados nos logs.
    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    public ResponseEntity<Map<String, Object>> conteudoInvalido() {
        return erro(HttpStatus.BAD_REQUEST, "CONTEUDO_INVALIDO");
    }

    @ExceptionHandler(ContaNaoAtivaExcecao.class)
    public ResponseEntity<Map<String, Object>> contaInativa() {
        return erro(HttpStatus.FORBIDDEN, "CONTA_INATIVA");
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> falha(ResponseStatusException falha) {
        var status = HttpStatus.valueOf(falha.getStatusCode().value());
        return erro(status, switch (status) {
            case LOCKED -> "CAPSULA_SELADA";
            case NOT_FOUND -> "CAPSULA_INDISPONIVEL";
            case CONFLICT -> "CAPSULA_JA_SELADA";
            case SERVICE_UNAVAILABLE -> "CAPSULAS_INDISPONIVEIS";
            default -> "OPERACAO_INVALIDA";
        });
    }

    private ResponseEntity<Map<String, Object>> resposta(Object dados, HttpStatus status) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(Map.of("sucesso", true, "dados", dados));
    }

    private ResponseEntity<Map<String, Object>> erro(HttpStatus status, String codigo) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore()).body(Map.of("sucesso", false, "codigo", codigo));
    }
}
