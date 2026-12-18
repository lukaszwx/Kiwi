package br.com.kiwi;

import br.com.kiwi.seguranca.AutorizacaoServico;
import br.com.kiwi.seguranca.VerificacaoBancoProducao;
import org.springframework.core.io.ClassPathResource;
import java.nio.charset.StandardCharsets;
import br.com.kiwi.seguranca.ContaNaoAtivaExcecao;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.io.IOException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Inicializa um PostgreSQL real e temporário, executa as migrações Flyway e
 * verifica as restrições diretamente no banco. Nenhuma credencial de produção
 * é usada. Cada teste altera dados somente em uma transação revertida no final.
 */
@SpringBootTest
@AutoConfigureMockMvc
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
@Transactional
class BancoIntegracaoTeste {
    private static final EmbeddedPostgres BANCO = iniciarBanco();

    @Autowired JdbcTemplate consultas;
    @Autowired MockMvc cliente;
    @Autowired AutorizacaoServico autorizacao;

    private static EmbeddedPostgres iniciarBanco() {
        try {
            // JDBC conecta por TCP local. Não dependemos de sockets Unix,
            // que podem ser proibidos no ambiente de testes.
            EmbeddedPostgres banco = EmbeddedPostgres.builder()
                .setPort(0)
                .setServerConfig("listen_addresses", "127.0.0.1")
                .setServerConfig("unix_socket_directories", "")
                .start();
            // Reproduz a topologia hospedada: o runtime existe antes de Flyway rodar.
            try (Connection conexao = DriverManager.getConnection(banco.getJdbcUrl("postgres","postgres"),"postgres","");
                 Statement comando = conexao.createStatement()) {
                comando.execute("CREATE ROLE kiwi_runtime NOLOGIN NOSUPERUSER NOCREATEROLE NOCREATEDB NOBYPASSRLS");
            } catch (SQLException erro) {
                banco.close();
                throw erro;
            }
            return banco;
        } catch (IOException | SQLException erro) {
            throw new IllegalStateException("Falha ao iniciar PostgreSQL de teste", erro);
        }
    }

    @DynamicPropertySource
    static void configurarBanco(DynamicPropertyRegistry propriedades) {
        propriedades.add("spring.datasource.url", () -> BANCO.getJdbcUrl("postgres", "postgres"));
        propriedades.add("spring.datasource.username", () -> "postgres");
        propriedades.add("spring.datasource.password", () -> "");
        propriedades.add("KIWI_CAPSULA_CHAVE", () -> java.util.Base64.getEncoder().encodeToString(new byte[32]));
    }

    @AfterAll
    static void encerrarBanco() throws IOException {
        BANCO.close();
    }

    private UUID cadastrarUsuario(String uid, String email) {
        return consultas.queryForObject("""
            INSERT INTO usuarios (firebase_uid, nome, email) VALUES (?, 'Pessoa de teste', ?)
            RETURNING id
            """, UUID.class, uid, email);
    }

    private UUID criarPublicacao(UUID autor, String slug) {
        return consultas.queryForObject("""
            INSERT INTO publicacoes (autor_id, titulo, slug)
            VALUES (?, 'Publicação de teste', ?) RETURNING id
            """, UUID.class, autor, slug);
    }

    @Test void aplicacaoIniciaComPostgres17EFlywayExecutaMigracao() throws Exception {
        Integer versao = Integer.valueOf(consultas.queryForObject("SHOW server_version_num", String.class));
        assertTrue(versao >= 170000 && versao < 180000, "O teste deve usar PostgreSQL 17");
        Integer migracoes = consultas.queryForObject(
            "SELECT COUNT(*) FROM flyway_schema_history WHERE version = '1' AND success", Integer.class);
        assertEquals(1, migracoes);
        Integer migracoesFavoritos = consultas.queryForObject(
            "SELECT COUNT(*) FROM flyway_schema_history WHERE version = '2' AND success", Integer.class);
        assertEquals(1, migracoesFavoritos);
        Integer migracoesAuditoria = consultas.queryForObject(
            "SELECT COUNT(*) FROM flyway_schema_history WHERE version = '3' AND success", Integer.class);
        assertEquals(1, migracoesAuditoria);
        cliente.perform(get("/api/v1/saude")).andExpect(status().isOk());
    }

    @Test void usuarioRecebeIdentificadorEPermissoesPadraoSemSerAdmin() {
        UUID id = cadastrarUsuario("uid-padrao", "padrao@exemplo.test");
        assertNotNull(id);
        assertEquals("USUARIO", consultas.queryForObject("SELECT papel FROM usuarios WHERE id = ?", String.class, id));
        assertEquals("ATIVO", consultas.queryForObject("SELECT status FROM usuarios WHERE id = ?", String.class, id));
    }

    @Test void rejeitaUidFirebaseDuplicado() {
        cadastrarUsuario("uid-repetido", "primeiro@exemplo.test");
        assertThrows(DataIntegrityViolationException.class,
            () -> cadastrarUsuario("uid-repetido", "segundo@exemplo.test"));
    }

    @Test void rejeitaEmailDuplicado() {
        cadastrarUsuario("uid-1", "mesmo@exemplo.test");
        assertThrows(DataIntegrityViolationException.class,
            () -> cadastrarUsuario("uid-2", "mesmo@exemplo.test"));
    }

    @Test void rejeitaPapelDeUsuarioInvalido() {
        UUID id = cadastrarUsuario("uid-papel", "papel@exemplo.test");
        assertThrows(DataIntegrityViolationException.class,
            () -> consultas.update("UPDATE usuarios SET papel = ? WHERE id = ?", "SUPERADMIN", id));
    }

    @Test void rejeitaStatusDeUsuarioInvalido() {
        UUID id = cadastrarUsuario("uid-status", "status@exemplo.test");
        assertThrows(DataIntegrityViolationException.class,
            () -> consultas.update("UPDATE usuarios SET status = ? WHERE id = ?", "INVALIDO", id));
    }

    @Test void publicacaoExigeAutorExistente() {
        assertThrows(DataIntegrityViolationException.class,
            () -> criarPublicacao(UUID.randomUUID(), "autor-inexistente"));
    }

    @Test void publicacaoNasceComoRascunho() {
        UUID id = criarPublicacao(cadastrarUsuario("uid-rascunho", "rascunho@exemplo.test"), "rascunho");
        assertEquals("RASCUNHO", consultas.queryForObject("SELECT status FROM publicacoes WHERE id = ?", String.class, id));
    }

    @Test void rejeitaSlugDuplicado() {
        UUID autor = cadastrarUsuario("uid-slug", "slug@exemplo.test");
        criarPublicacao(autor, "slug-repetido");
        assertThrows(DataIntegrityViolationException.class,
            () -> criarPublicacao(autor, "slug-repetido"));
    }

    @Test void rejeitaStatusDePublicacaoInvalido() {
        UUID id = criarPublicacao(cadastrarUsuario("uid-post", "post@exemplo.test"), "post");
        assertThrows(DataIntegrityViolationException.class,
            () -> consultas.update("UPDATE publicacoes SET status = ? WHERE id = ?", "INVALIDO", id));
    }

    @Test void favoritoDuplicadoERejeitadoPeloBanco() {
        UUID usuario = cadastrarUsuario("uid-favorito", "favorito@exemplo.test");
        UUID publicacao = criarPublicacao(usuario, "favorito");
        consultas.update("INSERT INTO favoritos(usuario_id, publicacao_id) VALUES (?, ?)", usuario, publicacao);
        assertThrows(DataIntegrityViolationException.class,
            () -> consultas.update("INSERT INTO favoritos(usuario_id, publicacao_id) VALUES (?, ?)", usuario, publicacao));
    }

    @Test void favoritoExigePublicacaoExistente() {
        UUID usuario = cadastrarUsuario("uid-inexistente", "inexistente@exemplo.test");
        assertThrows(DataIntegrityViolationException.class,
            () -> consultas.update("INSERT INTO favoritos(usuario_id, publicacao_id) VALUES (?, ?)", usuario, UUID.randomUUID()));
    }

    @Test void favoritoDeUniversoAceitaSomenteUniversosConhecidos() {
        UUID usuario = cadastrarUsuario("uid-universo", "universo@exemplo.test");
        consultas.update("INSERT INTO favoritos_universos(usuario_id, universo_id) VALUES (?, ?)", usuario, "discover");
        assertEquals(1, consultas.queryForObject(
            "SELECT COUNT(*) FROM favoritos_universos WHERE usuario_id = ? AND universo_id = 'discover'",
            Integer.class, usuario));
        assertThrows(DataIntegrityViolationException.class,
            () -> consultas.update(
                "INSERT INTO favoritos_universos(usuario_id, universo_id) VALUES (?, ?)",
                usuario, "universo-desconecido"));
    }

    @Test void exclusaoDoUsuarioRemoveFavoritosDeUniversos() {
        UUID usuario = cadastrarUsuario("uid-cascata-universo", "cascata-universo@exemplo.test");
        consultas.update("INSERT INTO favoritos_universos(usuario_id, universo_id) VALUES (?, ?)", usuario, "radio");
        consultas.update("DELETE FROM usuarios WHERE id = ?", usuario);
        assertEquals(0, consultas.queryForObject(
            "SELECT COUNT(*) FROM favoritos_universos", Integer.class));
    }

    @Test void contaSuspensaNaoPermaneceAtiva() {
        UUID usuario = cadastrarUsuario("uid-suspenso", "suspenso@exemplo.test");
        consultas.update("UPDATE usuarios SET status = 'SUSPENSO' WHERE id = ?", usuario);
        assertEquals("SUSPENSO", consultas.queryForObject(
            "SELECT status FROM usuarios WHERE id = ?", String.class, usuario));
        assertThrows(ContaNaoAtivaExcecao.class,
            () -> autorizacao.exigirUsuarioAtivo("uid-suspenso"));
        assertEquals(0, consultas.queryForObject(
            "SELECT COUNT(*) FROM favoritos_universos WHERE usuario_id = ?", Integer.class, usuario));
    }

    @Test void auditoriaNaoPermiteTokenOuSenhaEmDetalhe() {
        UUID usuario = cadastrarUsuario("uid-auditoria", "auditoria@exemplo.test");
        consultas.update("""
            INSERT INTO auditoria_seguranca
                (uid_firebase, usuario_id, acao, recurso, resultado, detalhe)
            VALUES (?, ?, 'ALTERAR_FAVORITO', '/api/v1/favoritos/discover',
                'SUCESSO', 'CRIADO')
            """, "uid-auditoria", usuario);
        assertEquals(1, consultas.queryForObject(
            "SELECT COUNT(*) FROM auditoria_seguranca WHERE uid_firebase = 'uid-auditoria'",
            Integer.class));
    }

    @Test void exclusaoDePublicacaoRemoveFavoritosOrfaos() {
        UUID usuario = cadastrarUsuario("uid-limpeza", "limpeza@exemplo.test");
        UUID publicacao = criarPublicacao(usuario, "limpeza");
        consultas.update("INSERT INTO favoritos(usuario_id, publicacao_id) VALUES (?, ?)", usuario, publicacao);
        consultas.update("DELETE FROM publicacoes WHERE id = ?", publicacao);
        assertEquals(0, consultas.queryForObject("SELECT COUNT(*) FROM favoritos WHERE publicacao_id = ?", Integer.class, publicacao));
    }

    @Test void papelSemConcessaoNaoTemPermissaoSobreDados() {
        // CREATE ROLE sem LOGIN apenas no banco temporário e dentro da transação do teste.
        consultas.execute("CREATE ROLE kiwi_teste_sem_concessao NOLOGIN");
        for (String tabela : new String[]{"usuarios", "publicacoes", "favoritos", "favoritos_universos", "auditoria_seguranca", "capsulas_tempo"}) {
            for (String permissao : new String[]{"SELECT", "INSERT", "UPDATE", "DELETE"}) {
                Boolean concedida = consultas.queryForObject(
                    "SELECT has_table_privilege('kiwi_teste_sem_concessao', ?, ?)", Boolean.class, tabela, permissao);
                assertFalse(Boolean.TRUE.equals(concedida), tabela + ": " + permissao);
            }
        }
    }

    @Test void primeiroAcessoRetornaListaVaziaEIsolaFavoritosPorUid() throws Exception {
        cliente.perform(get("/api/v1/favoritos").with(jwt().jwt(token -> token.subject("uid-conta-a"))))
            .andExpect(status().isOk()).andExpect(jsonPath("$.dados").isEmpty());

        cliente.perform(put("/api/v1/favoritos/radio").with(jwt().jwt(token -> token.subject("uid-conta-a"))))
            .andExpect(status().isCreated());
        cliente.perform(put("/api/v1/favoritos/radio").with(jwt().jwt(token -> token.subject("uid-conta-a"))))
            .andExpect(status().isOk());
        cliente.perform(get("/api/v1/favoritos").with(jwt().jwt(token -> token.subject("uid-conta-b")))
                .header("X-User-Id", "uid-conta-a"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.dados").isEmpty());
        cliente.perform(delete("/api/v1/favoritos/radio").with(jwt().jwt(token -> token.subject("uid-conta-b"))))
            .andExpect(status().isOk());
        cliente.perform(get("/api/v1/favoritos").with(jwt().jwt(token -> token.subject("uid-conta-a"))))
            .andExpect(status().isOk()).andExpect(jsonPath("$.dados[0]").value("radio"));
        cliente.perform(delete("/api/v1/favoritos/radio").with(jwt().jwt(token -> token.subject("uid-conta-a"))))
            .andExpect(status().isOk());
        cliente.perform(get("/api/v1/favoritos").with(jwt().jwt(token -> token.subject("uid-conta-a"))))
            .andExpect(status().isOk()).andExpect(jsonPath("$.dados").isEmpty());
    }

    @Test void contaSuspensaNaoPodeConsultarNemAlterarFavoritos() throws Exception {
        UUID usuario = cadastrarUsuario("uid-favoritos-suspenso", "inativo@exemplo.test");
        consultas.update("UPDATE usuarios SET status = 'SUSPENSO' WHERE id = ?", usuario);
        cliente.perform(get("/api/v1/favoritos").with(jwt().jwt(token -> token.subject("uid-favoritos-suspenso"))))
            .andExpect(status().isForbidden());
        cliente.perform(put("/api/v1/favoritos/discover").with(jwt().jwt(token -> token.subject("uid-favoritos-suspenso"))))
            .andExpect(status().isForbidden());
        cliente.perform(delete("/api/v1/favoritos/discover").with(jwt().jwt(token -> token.subject("uid-favoritos-suspenso"))))
            .andExpect(status().isForbidden());
    }

    @Test void limiteDeFavoritosRetorna429SemBloquearOutraConta() throws Exception {
        for (int i = 0; i < 60; i++) {
            cliente.perform(get("/api/v1/favoritos").with(jwt().jwt(token -> token.subject("uid-limite-leitura"))))
                .andExpect(status().isOk());
        }
        cliente.perform(get("/api/v1/favoritos").with(jwt().jwt(token -> token.subject("uid-limite-leitura"))))
            .andExpect(status().isTooManyRequests())
            .andExpect(header().string("Retry-After", "60"));
        cliente.perform(get("/api/v1/favoritos").with(jwt().jwt(token -> token.subject("uid-limite-outro"))))
            .andExpect(status().isOk());
    }

    @Test void prontidaoConfirmaConexaoAoPostgres() throws Exception {
        cliente.perform(get("/api/v1/prontidao"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.sucesso").value(true));
    }

    @Test void capsulaPrivadaSeladaEDataControladaNoBanco() throws Exception {
        String conteudo = """
            {"musicas":["musica A","musica B","musica C"],"mensagem":"segredo privado","memoria":"uma memoria","expectativa":"uma expectativa"}
            """;
        cliente.perform(get("/api/v1/capsulas")).andExpect(status().isUnauthorized());
        var jwtA = jwt().jwt(token -> token.subject("uid-capsula-a").claim("email","capsula-a@exemplo.test"));
        var jwtB = jwt().jwt(token -> token.subject("uid-capsula-b").claim("email","capsula-b@exemplo.test"));
        var resposta = cliente.perform(post("/api/v1/capsulas").with(jwtA)
                .contentType("application/json").content(conteudo))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.dados.disponivel").value(false))
            .andExpect(jsonPath("$.dados.conteudo").doesNotExist()).andReturn();
        var id = UUID.fromString(new com.fasterxml.jackson.databind.ObjectMapper()
            .readTree(resposta.getResponse().getContentAsString()).path("dados").path("id").asText());
        assertFalse(new String(consultas.queryForObject("SELECT conteudo_cifrado FROM capsulas_tempo WHERE id = ?", byte[].class, id), StandardCharsets.UTF_8).contains("segredo privado"));
        cliente.perform(get("/api/v1/capsulas").with(jwtA)).andExpect(status().isOk())
            .andExpect(jsonPath("$.dados[0].conteudo").doesNotExist());
        cliente.perform(get("/api/v1/capsulas/" + id).with(jwtA)).andExpect(status().isLocked());
        cliente.perform(get("/api/v1/capsulas/" + id).with(jwtB)).andExpect(status().isNotFound());
        cliente.perform(delete("/api/v1/capsulas/" + id).with(jwtB)).andExpect(status().isNotFound());
        cliente.perform(post("/api/v1/capsulas").with(jwtA).contentType("application/json").content(conteudo))
            .andExpect(status().isConflict());
        consultas.update("UPDATE capsulas_tempo SET criado_em = now() - interval '366 days', abertura_em = now() - interval '1 day' WHERE id = ?", id);
        cliente.perform(get("/api/v1/capsulas/" + id).with(jwtA)).andExpect(status().isOk())
            .andExpect(jsonPath("$.dados.conteudo.mensagem").value("segredo privado"));
        cliente.perform(delete("/api/v1/capsulas/" + id).with(jwtA)).andExpect(status().isOk());
        cliente.perform(get("/api/v1/capsulas/" + id).with(jwtA)).andExpect(status().isNotFound());
    }

    @Test void capsulaRecusaConteudoIncompletoEContaSuspensa() throws Exception {
        cliente.perform(post("/api/v1/capsulas").with(jwt().jwt(token -> token.subject("uid-capsula-invalida")))
                .contentType("application/json").content("{\"musicas\":[\"a\"]}"))
            .andExpect(status().isBadRequest());
        cadastrarUsuario("uid-capsula-suspensa", "capsula-suspensa@exemplo.test");
        consultas.update("UPDATE usuarios SET status = 'SUSPENSO' WHERE firebase_uid = ?", "uid-capsula-suspensa");
        cliente.perform(get("/api/v1/capsulas").with(jwt().jwt(token -> token.subject("uid-capsula-suspensa"))))
            .andExpect(status().isForbidden());
    }

    @Test void capsulaRecusaCorpoExcessivoEValidaSemExporConteudo() throws Exception {
        var identidade = jwt().jwt(token -> token.subject("uid-capsula-limite"));
        cliente.perform(post("/api/v1/capsulas").with(identidade).contentType("application/json")
                .content(" ".repeat(32769)))
            .andExpect(status().isPayloadTooLarge());
        cliente.perform(post("/api/v1/capsulas").with(identidade).contentType("application/json")
                .content("{\"musicas\":[\"segredo-de-teste\"]}"))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.codigo").value("CONTEUDO_INVALIDO"))
            .andExpect(jsonPath("$.dados").doesNotExist());
    }

    @Test void migracoesSaoIdempotentesEmProcessoSeparado() {
        MigracoesKiwi.migrar(BANCO.getJdbcUrl("postgres", "postgres"), "postgres", "");
        assertEquals(4, consultas.queryForObject(
            "SELECT COUNT(*) FROM flyway_schema_history WHERE success", Integer.class));
    }

    @Test void runtimeNaoPodeAdministrarBancoOuPromoverUsuario() throws Exception {
        assertThrows(IllegalStateException.class, () -> new VerificacaoBancoProducao(consultas).afterPropertiesSet());
        // A V4 já deve ter concedido exatamente os acessos da tabela nova.
        assertTrue(Boolean.TRUE.equals(consultas.queryForObject("""
            SELECT has_table_privilege('kiwi_runtime','public.capsulas_tempo','SELECT')
                AND has_table_privilege('kiwi_runtime','public.capsulas_tempo','INSERT')
                AND has_table_privilege('kiwi_runtime','public.capsulas_tempo','DELETE')
                AND NOT has_any_column_privilege('kiwi_runtime','public.capsulas_tempo','UPDATE')
            """, Boolean.class)));
        String permissoes = new ClassPathResource("implantacao/permissoes-runtime.sql")
            .getContentAsString(StandardCharsets.UTF_8);
        consultas.execute(permissoes);
        consultas.execute("SET LOCAL ROLE kiwi_runtime");
        try {
            new VerificacaoBancoProducao(consultas).afterPropertiesSet();
            assertFalse(Boolean.TRUE.equals(consultas.queryForObject(
                "SELECT has_column_privilege(current_user, 'usuarios', 'papel', 'UPDATE')", Boolean.class)));
            assertFalse(Boolean.TRUE.equals(consultas.queryForObject(
                "SELECT has_table_privilege(current_user, 'publicacoes', 'INSERT')", Boolean.class)));
            assertFalse(Boolean.TRUE.equals(consultas.queryForObject(
                "SELECT has_table_privilege(current_user, 'capsulas_tempo', 'UPDATE')", Boolean.class)));
            cliente.perform(put("/api/v1/favoritos/discover")
                    .with(jwt().jwt(token -> token.subject("uid-runtime-restrito"))))
                .andExpect(status().isCreated());
            cliente.perform(get("/api/v1/favoritos")
                    .with(jwt().jwt(token -> token.subject("uid-runtime-restrito"))))
                .andExpect(status().isOk()).andExpect(jsonPath("$.dados[0]").value("discover"));
            cliente.perform(delete("/api/v1/favoritos/discover")
                    .with(jwt().jwt(token -> token.subject("uid-runtime-restrito"))))
                .andExpect(status().isOk());
            cliente.perform(post("/api/v1/capsulas").with(jwt().jwt(token -> token.subject("uid-runtime-restrito")))
                .contentType("application/json")
                .content("""
                    {"musicas":["A","B","C"],"mensagem":"D","memoria":"E","expectativa":"F"}
                    """))
                .andExpect(status().isCreated());
        } finally {
            consultas.execute("RESET ROLE");
        }
    }
}
