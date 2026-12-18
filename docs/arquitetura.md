# Arquitetura e contratos

Monólito modular, frontend e backend implantados separadamente.

- Next.js/TypeScript, GSAP, CSS e ícones SVG; Three.js sob demanda.
- Spring Boot, Java 21, Spring Security, JPA, PostgreSQL (Neon), Flyway.
- Firebase Auth para identidade; verificar token, emissor, audiência, assinatura, expiração e revogação conforme a operação; vínculo pelo UID imutável.
- Firebase Storage / Cloud Storage para mídia, acesso autorizado através do backend.
- Vercel para frontend, Railway candidato para Java; ambientes separados.
- Maven, JUnit/Mockito, Testcontainers e Playwright.
- Distribuir privilégios entre uma role de migração e uma role de runtime, sem acesso público.

## Fluxo
Navegador → API Spring Boot → autenticação → autorização → DTO → Service → Repository → PostgreSQL.
Frontend nunca decide permissões ou propriedade de um recurso.

## Contratos previstos
Prefixo /api/v1. DTOs em português, sem atribuição automática de campos privilegiados.
GET /saude (implementado)
GET /identidade (implementado; token Firebase válido, retorna UID e emailVerificado)

GET/PATCH/DELETE /usuarios/me
GET/POST /publicacoes; GET /publicacoes/:slug; PATCH/DELETE /publicacoes/:id
GET /categorias; GET /colecoes; GET /colecoes/:slug
GET /radio/playlists
GET /favoritos (implementado: exige Bearer, retorna os universos favoritos do UID)
PUT/DELETE /favoritos/:id (implementado: opera somente nos IDs de universos permitidos)
Auditoria de segurança persistida em tabela própria para sucessos e negacoes de favoritos.

## Pendências de implantação

- Configurar ADC/Firebase Admin no ambiente implantado.
- Separar roles de migração e runtime no PostgreSQL.
- Validar PostgreSQL TLS em staging e produção.
- Configurar observabilidade, backup, restauração e rollback.
- Configurar HSTS no gateway/provedor; o backend envia CSP, frame, referrer e cache.
- Implementar e testar os módulos privados antes de remover os bloqueios por padrão.
POST /arquivos
GET /admin/metricas; GET /admin/auditoria

Apenas saúde é pública. A rota de identidade usa Spring Security Resource Server, RS256 e chaves públicas oficiais do Firebase, com emissor e audiência vinculados ao FIREBASE_PROJETO_ID. Nenhuma permissão de negócio é atribuída aos claims. Os favoritos exigem Bearer, consultam o status ATIVO e aplicam limite por UID. Rotas de usuários, conteúdo e administração permanecem fechadas. Revogação/desativação em tempo real pode ser ativada pelo Firebase Admin/ADC, mas ainda depende de credencial real e validação em staging. Autorizações por recurso dos módulos futuros continuam pendentes.
Respostas de sucesso incluem sucesso/dados; erros, código, mensagem e lista de erros por campo. Não retornar rastros de exceção.
Os módulos de mídia, radio, categorias e auditoria terão migrações e testes quando implementados. UUID não é autorização.

### Isolamento dos salvos

O armazenamento público do navegador contém apenas IDs de universos. Favoritos autenticados são consultados e alterados exclusivamente pela API quando configurada e ficam em memória no Backstage, sem união automática com os salvos locais. Desfazer só confirma após a operação inversa ser aceita. Sem API, o Backstage deixa explícito que os salvos são locais.
