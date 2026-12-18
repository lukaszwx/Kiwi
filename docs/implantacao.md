# Implantação do backend Kiwi

## Topologia

- Vercel: frontend existente, endereço oficial https://kiwi-seven-mu.vercel.app.
- Railway: dois serviços no mesmo projeto de staging, API Java (Dockerfile de `backend/`) e tarefa de migração separada. Não gerar domínio público para a tarefa de migração.
- Neon: PostgreSQL, banco dedicado, ambiente de staging isolado da produção.
- Firebase: projeto de identidade existente. Nunca criar outro login ou mudar o domínio autorizado por causa do backend.

## Variáveis (API Java)

| Nome | Valor ou origem |
|---|---|
| SPRING_PROFILES_ACTIVE | producao |
| BANCO_URL | JDBC do endpoint direto ou pool do banco, com `sslmode=verify-full&sslfactory=org.postgresql.ssl.DefaultJavaSSLFactory` |
| BANCO_USUARIO | kiwi_runtime |
| BANCO_SENHA | secret do runtime, separado do migrador |
| FIREBASE_PROJETO_ID | kiwi-5fd37 |
| FIREBASE_ADMIN_REVOGACAO | true |
| FIREBASE_ADMIN_CREDENCIAL_JSON | secret do Railway, caso não haja ADC |
| KIWI_FRONTEND_ORIGEM | https://kiwi-seven-mu.vercel.app |
| PORT | automático do provedor |

A credencial Firebase deve pertencer a uma conta de serviço dedicada com somente as permissões necessárias à consulta de usuários (Firebase Authentication Viewer, não Owner ou Admin). Preferir identidade federada/ADC quando disponível; a alternativa fora do Google Cloud é armazenar o JSON exclusivamente em uma variável secreta do serviço Java. Nunca colar JSON, senhas ou tokens no chat, Git ou Vercel. Se for usada uma chave, rotacioná-la de forma controlada.

## Tarefa de migração

1. Criar banco PostgreSQL 17 dedicado e duas roles distintas. A role de migração é proprietária das tabelas; `kiwi_runtime` não deve herdar `neon_superuser`, ser proprietária do banco nem ter CREATE, CREATEROLE, CREATEDB, SUPERUSER ou BYPASSRLS. Criar a role restrita mediante o SQL do provedor (não pela criação automática de role administrativa).
2. Serviço de migração: mesma imagem Docker, variável `BANCO_URL` do endpoint **direto** com TLS verificável, secrets `BANCO_MIGRACAO_USUARIO` e `BANCO_MIGRACAO_SENHA`. Comando de início: `java -jar /app/aplicativo.jar --migrar`. Não publicar porta; política de reinício Never. A tarefa termina após Flyway.
3. Executar como proprietário o script `backend/src/main/resources/implantacao/permissoes-runtime.sql`, que só concede os privilégios necessários aos endpoints implementados. Reaplicar após uma migração futura que introduza novas tabelas ou colunas.
4. No serviço da API, não configurar secrets do migrador. O perfil producao desliga Flyway e bloqueia a inicialização se a role for administrativa, se as versões 1–3 não estiverem aplicadas, se o TLS não verificar o servidor ou se a revogação não estiver habilitada. Para novas migrações, atualizar a verificação de versões.

## Railway e smoke test

- Diretório raiz `/backend`. Dockerfile existente; health check da API: `/api/v1/prontidao` (somente estado genérico da conexão).
- A API pode receber um domínio HTTPS próprio do Railway, necessário para as chamadas do navegador. Isso não altera o endereço público da interface nem os domínios OAuth autorizados.
- Antes de conectar o frontend: prontidão 200; identidade e favoritos sem token 401; rotas fechadas 403; CORS só para a origem oficial; conta Firebase temporária com token legítimo, alteração/reversão, isolamento de duas contas, revogação/desativação, 429 e auditoria. Confirmar também backup/restauração e procedimento de rollback. Nenhum teste deve tocar contas de usuários reais.
- Só então configurar `NEXT_PUBLIC_API_URL` em Production na Vercel e gerar novo build. Se houver regressão, restaurar o deployment anterior; o frontend volta a funcionar com salvos públicos locais sem perder os favoritos do servidor.

## Estado

Configuração e código preparados, sem provisionamento externo confirmado. A implantação e as validações reais permanecem pendentes até conectar as contas de infraestrutura e criar os secrets no ambiente correto.


## Validação de preparação (18/12/2026)

GitHub Actions: [execução 50368108524](https://github.com/lukaszwx/Kiwi/actions/runs/50368108524). Código de implantação aprovado com 92 testes Java, zero falhas, zero erros; build Docker e Next.js aprovados; TypeScript e Playwright (modos local e remoto) aprovados. Os testes do PostgreSQL temporário verificaram a execução separada de migrações, prontidão e as concessões da role restrita; não constituem validação dos serviços hospedados. Não ativar NEXT_PUBLIC_API_URL antes do smoke test de staging.
