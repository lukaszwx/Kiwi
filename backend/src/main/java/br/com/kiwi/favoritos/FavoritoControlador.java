package br.com.kiwi.favoritos;

import java.util.Map;
import br.com.kiwi.seguranca.AuditoriaServico;
import br.com.kiwi.seguranca.ContaNaoAtivaExcecao;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class FavoritoControlador {

    private final FavoritoServico servico;
    private final AuditoriaServico auditoria;

    public FavoritoControlador(FavoritoServico servico, AuditoriaServico auditoria) {
        this.servico = servico;
        this.auditoria = auditoria;
    }

    @GetMapping("/api/v1/favoritos")
    public ResponseEntity<Map<String, Object>> listar(@AuthenticationPrincipal Jwt identidade) {
        String uid = identidade.getSubject();
        var dados = servico.listar(uid);
        auditoria.registrarSemUsuario(uid, "LISTAR_FAVORITOS", "/api/v1/favoritos", "SUCESSO", null);
        return resposta(dados, HttpStatus.OK);
    }

    @PutMapping("/api/v1/favoritos/{universoId}")
    public ResponseEntity<Map<String, Object>> salvar(
        @AuthenticationPrincipal Jwt identidade,
        @PathVariable String universoId
    ) {
        boolean criado = servico.salvar(
            identidade.getSubject(),
            universoId,
            identidade.getClaimAsString("name"),
            identidade.getClaimAsString("email")
        );
        auditoria.registrar(uid(identidade), "ALTERAR_FAVORITO", "/api/v1/favoritos/" + universoId,
            "SUCESSO", criado ? "CRIADO" : "JA_EXISTENTE");
        return resposta(Map.of("universoId", universoId, "criado", criado), criado ? HttpStatus.CREATED : HttpStatus.OK);
    }

    @DeleteMapping("/api/v1/favoritos/{universoId}")
    public ResponseEntity<Map<String, Object>> remover(
        @AuthenticationPrincipal Jwt identidade,
        @PathVariable String universoId
    ) {
        servico.remover(
            identidade.getSubject(),
            universoId,
            identidade.getClaimAsString("name"),
            identidade.getClaimAsString("email")
        );
        auditoria.registrar(uid(identidade), "REMOVER_FAVORITO", "/api/v1/favoritos/" + universoId,
            "SUCESSO", null);
        return resposta(Map.of("universoId", universoId), HttpStatus.OK);
    }

    private ResponseEntity<Map<String, Object>> resposta(Object dados, HttpStatus status) {
        return ResponseEntity.status(status).cacheControl(CacheControl.noStore())
            .body(Map.of("sucesso", true, "dados", dados));
    }

    @ExceptionHandler(UniversoInvalidoExcecao.class)
    public ResponseEntity<Map<String, Object>> universoInvalido() {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).cacheControl(CacheControl.noStore())
            .body(Map.of("sucesso", false, "codigo", "UNIVERSO_INVALIDO",
                "mensagem", "Universo desconhecido."));
    }

    @ExceptionHandler(ContaNaoAtivaExcecao.class)
    public ResponseEntity<Map<String, Object>> contaNaoAtiva(
        @AuthenticationPrincipal Jwt identidade
    ) {
        if (identidade != null) auditoria.registrarSemUsuario(
            identidade.getSubject(), "ACESSO_FAVORITOS", "/api/v1/favoritos",
            "NEGADO", "CONTA_INATIVA");
        return ResponseEntity.status(HttpStatus.FORBIDDEN).cacheControl(CacheControl.noStore())
            .body(Map.of("sucesso", false, "codigo", "CONTA_NAO_ATIVA",
                "mensagem", "Conta indisponivel."));
    }

    private String uid(Jwt identidade) {
        return identidade.getSubject();
    }
}
