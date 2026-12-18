# Verificação do backend Kiwi — v0.1

## Execução reproduzível

Requisitos: JDK 21 completo (incluindo javac), Maven e acesso ao Maven Central.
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
| Integração Spring Boot, PostgreSQL e Flyway | 14 | 0 | 0 | 0 |
| Identidade Firebase (RSA, JWKS local e HTTP MockMvc) | 36 | 0 | 0 | 0 |
| Total | 76 | 0 | 0 | 0 |

Maven clean verify: BUILD SUCCESS. JAR executável empacotado.

### Casos cobertos

- Saúde anônima, resposta estrita, cabeçalhos de proteção.
- Rotas privadas e rotas não liberadas negadas.
- Métodos não permitidos sobre saúde (inclusive com CSRF válido).
- Identidades de teste e cabeçalhos forjados não contornam bloqueios.
- Migração Flyway v1 aplicada sobre PostgreSQL 17 real.
- UUID, papel USUARIO e status padrão criados corretamente.
- Restrições de UID, e-mail, slug, status, papel, chaves estrangeiras e favoritos duplicados.
- Cascata de favoritos ao excluir publicação e privilégios negados a uma role sem concessão.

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

A aprovação cobre a base existente, não funcionalidades futuras. A validação de assinatura e claims do Firebase não consulta revogação/desativação da conta em tempo real; um token válido pode continuar aceito até expirar. Revogação, autenticação real com Google, confirmação/recuperação de e-mail, autorização granular e por proprietário, perfis, rate limiting, Storage, CORS e auditoria serão testados quando implementados. O Neon e o Railway reais ainda não foram
configurados; o PostgreSQL de teste não é um teste de configuração de produção.
A imagem Docker foi preparada para rodar a compilação e testes como usuário
sem privilégios, mas Docker não estava disponível no ambiente para verificar o build.
O GitHub Actions usa mvn verify para repetir as verificações nos próximos commits.
