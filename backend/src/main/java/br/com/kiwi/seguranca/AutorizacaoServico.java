package br.com.kiwi.seguranca;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class AutorizacaoServico {

    private final JdbcTemplate consultas;

    public AutorizacaoServico(JdbcTemplate consultas) {
        this.consultas = consultas;
    }

    public String exigirUsuarioAtivo(String uid) {
        try {
            String estado = consultas.queryForObject(
                "SELECT status FROM usuarios WHERE firebase_uid = ?",
                String.class, uid);
            if (!"ATIVO".equals(estado)) throw new ContaNaoAtivaExcecao();
            return estado;
        } catch (EmptyResultDataAccessException erro) {
            throw new ContaNaoAtivaExcecao();
        }
    }

    public void exigirUsuarioAtivoExistenteOuNovo(String uid) {
        try {
            String estado = consultas.queryForObject(
                "SELECT status FROM usuarios WHERE firebase_uid = ?", String.class, uid);
            if (!"ATIVO".equals(estado)) throw new ContaNaoAtivaExcecao();
        } catch (EmptyResultDataAccessException ignorado) {
            // O primeiro acesso cria o usuario como ATIVO.
        }
    }

    public void exigirAdmin(String uid) {
        try {
            String estado = consultas.queryForObject("""
                SELECT CONCAT(papel, ':', status)
                FROM usuarios WHERE firebase_uid = ?
                """, String.class, uid);
            if (!"ADMIN:ATIVO".equals(estado)) throw new ContaNaoAtivaExcecao();
        } catch (EmptyResultDataAccessException erro) {
            throw new ContaNaoAtivaExcecao();
        }
    }
}
