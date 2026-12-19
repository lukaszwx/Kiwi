# Verificação do backend Kiwi — v0.1

## Execução reproduzível

Requisitos: JDK 25 completo (incluindo javac), Maven e acesso ao Maven Central.
A suíte inicializa um PostgreSQL 17 temporário, em um usuário sem privilégios do sistema.
Não necessita de Docker, Neon, Firebase, nem das credenciais reais da Kiwi.
O banco de teste ouve em loopback; os registros de cada teste são revertidos em transação.

```sh
cd backend
mvn clean verify
```

A configuração Surefire reconhece testes em português (Teste/Testes e convenções Java)
e falha quando não encontra nenhum teste. Mockito usa agente explícito na JVM de testes.
As dependências do PostgreSQL temporário e Mockito são exclusivas de teste.

## Resultado registrado em 18/12/2026

JDK Temurin 21.0.13.1, Spring Boot 3.5.8, PostgreSQL 17.12.

| Grupo | Executados | Falhas | Erros | Ignorados |
|---|---:|---:|---:|---:|
| Segurança HTTP (MockMvc) | 26 | 0 | 0 | 0 |
| Integração Spring Boot, PostgreSQL e Flyway | 18 | 0 | 0 | 0 |
| Identidade Firebase (RSA, JWKS local e HTTP MockMvc) | 36 | 0 | 0 | 0 |
| Configuração de implantação | 3 | 0 | 0 | 0 |
| Total | 83 | 0 | 0 | 0 |

Maven clean verify: BUILD SUCCESS. JAR executável empacotado.

### Casos cobertos

- Saúde anônima, resposta estrita, cabeçalhos de proteção.
- Rotas privadas e rotas não liberadas negadas.
- Métodos não permitidos sobre saúde (inclusive com CSRF válido).
- Identidades de teste e cabeçalhos forjados não contornam bloqueios.
- Migrações Flyway v1 e v2 aplicadas sobre PostgreSQL 17 real.
- UUID, papel USUARIO e status padrão criados corretamente.
- Restrições de UID, e-mail, slug, status, papel, chaves estrangeiras e favoritos duplicados.
- Cascata de favoritos ao excluir publicação e privilégios negados a uma role sem concessão.
- Favoritos de universos restritos a IDs conhecidos, duplicados evitados pela chave primária e remoção em cascata ao excluir o usuário.
- Consulta a `/api/v1/favoritos` sem Bearer retorna 401.
- Migração Flyway V3 cria a auditoria sem armazenar token ou segredo.
- Conta suspensa é rejeitada pelo serviço de autorização.
- Configuração de produção exige variáveis, PostgreSQL TLS e origem HTTPS.

## Limites da aprovação atual

Os 83 testes cobrem o código local e PostgreSQL temporário. Não foram aprovados:

- Revogação/desativação real com credencial administrativa Firebase em staging.
- Configuração Neon/Railway real.
- Conexão TLS e separação de roles de banco em produção.
- Build Docker local, pois Docker não está instalado no ambiente atual.
- Smoke test HTTPS/CORS, backup/restauração e rollback em staging.
- MFA administrativo e autorização por proprietário/papel em módulos futuros.
- Rate limiting distribuído entre múltiplas instâncias.

### Verificação adicional do JAR

O pacote gerado foi executado com um PostgreSQL temporário separado em loopback,
protegido por senha aleatória e autenticação SCRAM. Verificado por requisições HTTP reais:

- GET /api/v1/saude: 200 com JSON esperado.
- GET /api/v1/admin/metricas, /api/v1/usuarios/me, /api/v1/publicacoes, /actuator/env: 403.
- GET administrativo com token falso e cabeçalho de papel ADMIN: 403.
- POST publicação sem autorização: 403.
- Migração Flyway v1 aplicada na inicialização.
- Nenhum usuário/senha padrão gerado.
- Dependências exclusivas de teste ausentes do JAR de produção.

## Teste adicional de identidade com o Firebase real

O Java empacotado foi inicializado em loopback com PostgreSQL temporário protegido por SCRAM. O teste usou um cadastro temporário em domínio reservado, senha aleatória, sem envio de e-mail, sem dados pessoais e sem chave administrativa. Após o teste, a conta foi excluída com sucesso.

| Verificação | Resultado |
|---|---|
| Cadastro por e-mail/senha no Firebase | Aprovado |
| Login por e-mail/senha no Firebase | Aprovado |
| Java: identidade sem token | HTTP 401 |
| Java: token com assinatura real do Firebase | HTTP 200; UID igual ao emitido e e-mail não verificado |
| Java: assinatura adulterada | HTTP 401 |
| Java: rota administrativa com token legítimo | HTTP 403 |
| Remoção da conta temporária | Aprovada |

Os testes unitários/de integração da identidade também exercitam assinaturas RSA locais (sem depender de rede externa), emissor, audiência, UID, kid, alg, expiração, emissão e tempo de autenticação, provedor permitido, tenant, tipo de email_verified, e rejeição de tokens em query/cookie, usuários de sessão, escritas e acesso a outros módulos. Nenhuma chave de teste privada é armazenada no Git.

## Limites

A aprovação cobre a base existente, não funcionalidades futuras. Por padrão, a validação de assinatura e claims não consulta revogação/desativação administrativa em tempo real; ela pode ser ativada com credencial ADC e `FIREBASE_ADMIN_REVOGACAO=true`. Revogação real, MFA administrativo, autorização granular por proprietário, Storage, implantação Neon/Railway e rate limiting distribuído continuam pendentes de staging/produção. Google, confirmação e recuperação já foram validados em ambiente real; a suite atual continua exercitando o modo local seguro. O Neon e o Railway reais ainda não foram
configurados; o PostgreSQL de teste não é um teste de configuração de produção.
A imagem Docker foi preparada para rodar a compilação e testes como usuário
sem privilégios, mas Docker não estava disponível no ambiente para verificar o build.
O GitHub Actions usa mvn verify para repetir as verificações nos próximos commits.

## Revisão para integração no endereço original

Foram adicionados testes de integração com PostgreSQL temporário e MockMvc para primeira consulta vazia, idempotência, isolamento de contas, suspensão e resposta 429 com Retry-After. O JWT simulado nesses testes verifica autorização de recursos; a assinatura e os claims continuam cobertos pelos testes próprios de identidade. Resultado confirmado: 86 testes Java aprovados, zero falhas, zero erros e zero ignorados; build Docker aprovado. [Execução no GitHub Actions](https://github.com/lukaszwx/Kiwi/actions/runs/50365884843). Nenhum banco de produção foi utilizado.
