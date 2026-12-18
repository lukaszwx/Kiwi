package br.com.kiwi.favoritos;

import java.util.List;
import java.util.Set;
import br.com.kiwi.seguranca.AutorizacaoServico;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FavoritoServico {

    private static final Set<String> UNIVERSOS = Set.of("discover", "radio", "tools", "collections");

    private final JdbcTemplate consultas;
    private final AutorizacaoServico autorizacao;

    public FavoritoServico(JdbcTemplate consultas, AutorizacaoServico autorizacao) {
        this.consultas = consultas;
        this.autorizacao = autorizacao;
    }

    @Transactional
    public void garantirUsuario(String uid, String nome, String email) {
        try {
            String status = consultas.queryForObject(
                "SELECT status FROM usuarios WHERE firebase_uid = ?", String.class, uid);
            if (!"ATIVO".equals(status)) throw new br.com.kiwi.seguranca.ContaNaoAtivaExcecao();
        } catch (org.springframework.dao.EmptyResultDataAccessException ignorado) {
            // Primeiro uso: o usuario sera criado abaixo como ATIVO.
        }
        String nomeLimpo = nome == null || nome.trim().isEmpty()
            ? "Usuario Kiwi"
            : nome.trim().substring(0, Math.min(nome.trim().length(), 120));
        int registrados = consultas.update("""
            INSERT INTO usuarios (firebase_uid, nome, email)
            VALUES (?, ?, ?)
            ON CONFLICT (firebase_uid) DO UPDATE
            SET nome = EXCLUDED.nome,
                email = COALESCE(EXCLUDED.email, usuarios.email),
                atualizado_em = now()
            WHERE usuarios.status = 'ATIVO'
            """, uid, nomeLimpo, email);
        // A condição do upsert também protege contra suspensão concorrente.
        if (registrados == 0) throw new br.com.kiwi.seguranca.ContaNaoAtivaExcecao();
    }

    @Transactional(readOnly = true)
    public List<String> listar(String uid) {
        // Uma identidade nova começa sem favoritos; contas inativas continuam bloqueadas.
        autorizacao.exigirUsuarioAtivoExistenteOuNovo(uid);
        return consultas.query("""
            SELECT f.universo_id
            FROM favoritos_universos f
            JOIN usuarios u ON u.id = f.usuario_id
            WHERE u.firebase_uid = ? AND u.status = 'ATIVO'
            ORDER BY f.criado_em, f.universo_id
            """, (resultado, linha) -> resultado.getString("universo_id"), uid);
    }

    @Transactional
    public boolean salvar(String uid, String universoId, String nome, String email) {
        validarUniverso(universoId);
        autorizacao.exigirUsuarioAtivoExistenteOuNovo(uid);
        garantirUsuario(uid, nome, email);
        int alterados = consultas.update("""
            INSERT INTO favoritos_universos (usuario_id, universo_id)
            SELECT id, ? FROM usuarios WHERE firebase_uid = ?
            ON CONFLICT (usuario_id, universo_id) DO NOTHING
            """, universoId, uid);
        return alterados > 0;
    }

    @Transactional
    public boolean remover(String uid, String universoId, String nome, String email) {
        validarUniverso(universoId);
        autorizacao.exigirUsuarioAtivoExistenteOuNovo(uid);
        garantirUsuario(uid, nome, email);
        int alterados = consultas.update("""
            DELETE FROM favoritos_universos
            WHERE usuario_id = (SELECT id FROM usuarios WHERE firebase_uid = ?)
              AND universo_id = ?
            """, uid, universoId);
        return alterados > 0;
    }

    private void validarUniverso(String universoId) {
        if (universoId == null || !UNIVERSOS.contains(universoId)) {
            throw new UniversoInvalidoExcecao();
        }
    }
}
