package br.com.kiwi.capsulas;

import br.com.kiwi.favoritos.FavoritoServico;
import br.com.kiwi.seguranca.AutorizacaoServico;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CapsulaServico {
    public record Resumo(UUID id, int edicao, OffsetDateTime criadaEm, OffsetDateTime aberturaEm, boolean disponivel) {}
    public record Aberta(Resumo resumo, ConteudoCapsula conteudo) {}

    private final JdbcTemplate consultas;
    private final AutorizacaoServico autorizacao;
    private final FavoritoServico usuarios;
    private final CifraCapsula cifra;
    private final ObjectMapper json;

    public CapsulaServico(JdbcTemplate consultas, AutorizacaoServico autorizacao, FavoritoServico usuarios, CifraCapsula cifra, ObjectMapper json) {
        this.consultas = consultas;
        this.autorizacao = autorizacao;
        this.usuarios = usuarios;
        this.cifra = cifra;
        this.json = json;
    }

    public boolean habilitada() { return cifra.habilitada(); }

    private void exigirDisponivel() {
        if (!habilitada()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Capsulas indisponiveis");
    }

    @Transactional(readOnly = true)
    public List<Resumo> listar(String uid) {
        exigirDisponivel();
        autorizacao.exigirUsuarioAtivoExistenteOuNovo(uid);
        // Sem selecionar o ciphertext, mesmo para o dono de uma capsula fechada.
        return consultas.query("""
            SELECT c.id, c.edicao, c.criado_em, c.abertura_em, c.abertura_em <= now() AS disponivel
            FROM capsulas_tempo c JOIN usuarios u ON u.id = c.usuario_id
            WHERE u.firebase_uid = ? AND u.status = 'ATIVO'
            ORDER BY c.criado_em DESC
            """, (r, linha) -> resumo(r), uid);
    }

    @Transactional
    public Resumo selar(String uid, String nome, String email, ConteudoCapsula recebido) {
        exigirDisponivel();
        autorizacao.exigirUsuarioAtivoExistenteOuNovo(uid);
        usuarios.garantirUsuario(uid, nome, email);
        UUID id = UUID.randomUUID();
        byte[] cifrado;
        try {
            var conteudo = new ConteudoCapsula(recebido.musicas().stream().map(String::trim).toList(),
                recebido.mensagem().trim(), recebido.memoria().trim(), recebido.expectativa().trim());
            cifrado = cifra.cifrar(json.writeValueAsBytes(conteudo), contexto(uid, id));
        } catch (Exception falha) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Conteudo invalido");
        }
        var criadas = consultas.query("""
            INSERT INTO capsulas_tempo (id, usuario_id, edicao, abertura_em, conteudo_cifrado)
            SELECT ?, id, EXTRACT(YEAR FROM now() AT TIME ZONE 'UTC')::int, now() + interval '365 days', ?
            FROM usuarios WHERE firebase_uid = ? AND status = 'ATIVO'
            ON CONFLICT (usuario_id, edicao) DO NOTHING
            RETURNING id, edicao, criado_em, abertura_em, false AS disponivel
            """, (r, linha) -> resumo(r), id, cifrado, uid);
        if (criadas.isEmpty()) throw new ResponseStatusException(HttpStatus.CONFLICT, "Uma capsula por edicao");
        return criadas.getFirst();
    }

    @Transactional(readOnly = true)
    public Aberta abrir(String uid, UUID id) {
        exigirDisponivel();
        autorizacao.exigirUsuarioAtivoExistenteOuNovo(uid);
        // O banco valida propriedade e data; o conteudo nunca e lido antes do prazo.
        var abertas = consultas.query("""
            SELECT c.id, c.edicao, c.criado_em, c.abertura_em, true AS disponivel, c.conteudo_cifrado
            FROM capsulas_tempo c JOIN usuarios u ON u.id = c.usuario_id
            WHERE c.id = ? AND u.firebase_uid = ? AND u.status = 'ATIVO' AND c.abertura_em <= now()
            """, (r, linha) -> {
            try {
                var conteudo = json.readValue(cifra.decifrar(r.getBytes("conteudo_cifrado"), contexto(uid, id)), ConteudoCapsula.class);
                return new Aberta(resumo(r), conteudo);
            } catch (Exception falha) {
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Capsula indisponivel");
            }
        }, id, uid);
        if (!abertas.isEmpty()) return abertas.getFirst();
        Boolean existe = consultas.queryForObject("""
            SELECT EXISTS (SELECT 1 FROM capsulas_tempo c JOIN usuarios u ON u.id = c.usuario_id
            WHERE c.id = ? AND u.firebase_uid = ? AND u.status = 'ATIVO')
            """, Boolean.class, id, uid);
        throw new ResponseStatusException(Boolean.TRUE.equals(existe) ? HttpStatus.LOCKED : HttpStatus.NOT_FOUND);
    }

    @Transactional
    public void excluir(String uid, UUID id) {
        // Excluir deve continuar disponivel mesmo se a chave nao estiver configurada.
        autorizacao.exigirUsuarioAtivoExistenteOuNovo(uid);
        int removidas = consultas.update("""
            DELETE FROM capsulas_tempo c USING usuarios u
            WHERE c.usuario_id = u.id AND c.id = ? AND u.firebase_uid = ? AND u.status = 'ATIVO'
            """, id, uid);
        if (removidas == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    private static String contexto(String uid, UUID id) { return "kiwi:capsula:v1:" + uid + ":" + id; }

    private static Resumo resumo(ResultSet r) throws SQLException {
        return new Resumo(r.getObject("id", UUID.class), r.getInt("edicao"),
            r.getObject("criado_em", OffsetDateTime.class), r.getObject("abertura_em", OffsetDateTime.class),
            r.getBoolean("disponivel"));
    }
}
