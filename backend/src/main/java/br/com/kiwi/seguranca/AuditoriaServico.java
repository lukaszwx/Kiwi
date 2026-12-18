package br.com.kiwi.seguranca;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class AuditoriaServico {

    private final JdbcTemplate consultas;

    public AuditoriaServico(JdbcTemplate consultas) {
        this.consultas = consultas;
    }

    public void registrar(String uid, String acao, String recurso, String resultado, String detalhe) {
        consultas.update("""
            INSERT INTO auditoria_seguranca
                (uid_firebase, usuario_id, acao, recurso, resultado, detalhe)
            SELECT ?, u.id, ?, ?, ?, ?
            FROM (SELECT id FROM usuarios WHERE firebase_uid = ?) u
            """, uid, acao, recurso, resultado, detalhe, uid);
    }

    public void registrarSemUsuario(String uid, String acao, String recurso, String resultado, String detalhe) {
        consultas.update("""
            INSERT INTO auditoria_seguranca
                (uid_firebase, acao, recurso, resultado, detalhe)
            VALUES (?, ?, ?, ?, ?)
            """, uid, acao, recurso, resultado, detalhe);
    }
}
