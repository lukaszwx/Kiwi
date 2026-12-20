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

### Recuperação e rotação da chave das cápsulas

- `KIWI_CAPSULA_CHAVE` é uma chave AES-256 exclusiva da API. O valor nunca deve ser registrado no Git, documentação, issue, chat ou logs.
- Manter um backup seguro e separado do Railway, com acesso restrito ao responsável. O backup deve conter o valor original e uma indicação de quando foi criado.
- Antes de rotacionar, confirmar que o deploy atual está estável e que existe plano de rollback. Não rotacionar durante uma janela de uso real sem autorização.
- Gerar uma nova chave aleatória de exatamente 32 bytes e codificá-la em Base64. Validar o tamanho sem imprimir o valor.
- Configurar a nova chave somente no serviço `kiwi-api`, nunca na tarefa de migração, Vercel ou frontend.
- Fazer redeploy controlado da API e testar autenticação, selar, listar, excluir e falha fechada.
- A troca de chave torna irrecuperáveis cápsulas cifradas com a chave anterior. Não remover o backup antigo antes de confirmar que não existem cápsulas reais que dependam dele.
- Para uma rotação com conteúdo existente, executar um procedimento de recriptografia controlado antes de remover a chave anterior. Não usar o navegador para recriptografar conteúdo privado.
- Após a confirmação, registrar apenas a data, o responsável, o deploy e o resultado da validação. Nunca registrar o valor da chave.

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

Em 18/12/2026, a API Java foi implantada no Railway, no ambiente staging, e a prévia pública passou a usar seus favoritos autenticados. O domínio oficial do frontend permanece https://kiwi-seven-mu.vercel.app. O endereço HTTPS técnico da API é https://kiwi-api-staging.up.railway.app; somente a API, não a tarefa de migração, possui domínio. A configuração de produção da Vercel contém apenas a URL pública da API, sem credenciais administrativas.

- Railway: projeto Kiwi, serviços kiwi-api e kiwi-migracoes. O deploy histórico anterior usava o commit `e97af9d44cea1777ab870362b47f5a158ee67b9b`; em 19/12/2026, API e tarefa de migração receberam o commit específico `c4e3ad198e9c0528b6098a85c7b1d048c4afa4ab`.
- Neon: PostgreSQL 17 dedicado; branch staging e role kiwi_runtime sem privilégios administrativos. As migrações V1–V4 foram confirmadas e as concessões restritas verificadas por consultas ao catálogo.
- Firebase: conta de serviço kiwi-backend dedicada; proprietário confirmou o papel Firebase Authentication Viewer. JSON fornecido no Railway, não no GitHub ou na Vercel.
- Smoke test hospedado: os quatro verificadores do Railway passaram (3e729820-fbbd-4015-96d2-c8b85c80d854, 4ed0f2a9-97aa-4f4b-992f-59f7a4076985, 77297feb-4e3b-408c-8df7-57026f5d3dbd, 98c8d477-a617-4961-90f7-ac88ae42b31d). Saúde/prontidão, 401 sem token e com token inválido, CORS, identidade real, isolamento por UID, PUT idempotente, DELETE, 403 administrativo, rejeição de token de conta temporária excluída e limite de 60 consultas por conta com 429 foram comprovados. Teste específico de desativação de conta sem exclusão ainda pendente.
- Restauração: Neon criou a branch isolada teste-restauracao a partir do LSN `0/1B71E00`. Consultas confirmaram as três migrações, 70 registros de auditoria e zero favoritos, tal como no ponto de recuperação. A janela de histórico configurada é de seis horas; a branch foi mantida para inspeção e deve ser removida posteriormente mediante autorização.
- Vercel: redeploy de produção `dpl_7uYPPbpShTKkr4ECuWygp6kcarUP`, commit frontend `46da9b8ccd265f27774404048fc1c8fe29cfda5e`, status READY. Domínio original confirmou o novo deployment; Home e Backstage retornaram HTTP 200 e o bundle servido contém a URL da API e o endpoint de favoritos. Logs de erro/fatal consultados não retornaram registros. Deployment anterior `dpl_8VZsQQyN4VjSgf2igGevgAtikMrz` é candidato a rollback.
- Custos: Railway em trial, sem plano pago contratado; Neon Free. O backend pode adormecer por inatividade, portanto não há garantia de disponibilidade contínua ou latência de primeira chamada. A janela de recuperação gratuita também é limitada.

A experiência completa de login e favoritos no navegador do proprietário deve ser validada no domínio oficial. O ambiente ainda é uma prévia: não abrir módulos administrativos ou realizar lançamento público sem revisar políticas, observabilidade e permissões por recurso. O código de infraestrutura permanece na branch de implantação até integrar ao main de forma revisada.

## Atualização do frontend (19/12/2026)

- O `main` do GitHub recebeu o commit `52eeca99b435254acbc086c3644b3fd001ffe9ac`, que refina o dock móvel.
- O ambiente local confirmou frontend em `http://localhost:3000`, TypeScript, build de produção e os testes de navegação.
- A suíte E2E completa no modo remoto passou com 17 testes e 1 teste específico de salvos locais ignorado.
- O dock compacto usa cápsula de 76 px, Início central, recolhimento dos itens externos por transform/opacidade, atraso de 350 ms, expansão no topo, safe area, ARIA e `prefers-reduced-motion`.
- O deploy automático da Vercel foi iniciado pela atualização do `main`; o status final do deployment deve ser confirmado no painel da Vercel antes de declarar publicação concluída.
- CORS/HTTPS confirmados em 19/12/2026: o preflight da origem oficial `https://kiwi-seven-mu.vercel.app` respondeu 200 com headers permitidos; uma origem não autorizada respondeu 403 com `Invalid CORS request`. O CSP também foi confirmado no retorno do staging.

## Validação das cápsulas (19/12/2026)

- Deploy da migração `3540abb1-e41c-4f5e-9106-5ff64c0176dd`: build aprovado com 97 testes, zero falhas e zero erros; Flyway aplicou a V4 e deixou o schema em versão 4.
- Deploy da API `2166ffb4-cace-458e-ac23-b2af9e7eb3a6`: status SUCCESS, commit `c4e3ad198e9c0528b6098a85c7b1d048c4afa4ab`.
- `KIWI_CAPSULA_CHAVE` está no serviço da API e decodifica para 32 bytes; o responsável confirmou backup seguro.
- O script `permissoes-runtime.sql` foi aplicado com as credenciais do migrador. `kiwi_runtime` possui SELECT, INSERT e DELETE em `capsulas_tempo`, sem UPDATE ou TRUNCATE, e permanece sem privilégios administrativos.
- Prontidão e saúde responderam HTTP 200; a rota de cápsulas sem token respondeu HTTP 401.
- Smoke test real com duas contas temporárias: autenticação, selagem, listagem, isolamento entre UIDs, conflito da segunda cápsula, não abertura antes do prazo e exclusão aprovados. As contas foram removidas ao final.
- Teste controlado local: abertura após prazo aprovada no PostgreSQL temporário; sem chave, listar/selar/abrir respondem 503 e excluir permanece disponível.
- Os logs do deploy atual não registraram tokens, senhas, chave, ciphertext ou conteúdo privado de teste.
- Revogação por exclusão confirmada em 19/12/2026: uma conta temporária foi excluída e o staging respondeu HTTP 401 ao receber seu ID token.
- Teste de desativação concluído em 19/12/2026: uma conta temporária foi desativada, o token antigo respondeu HTTP 401 e a conta foi excluída ao final.
- O script manteve o token em memória, não salvou credenciais e confirmou cleanup de todas as contas temporárias. Nenhum usuário real foi alterado.
- Rate limiting confirmado em 19/12/2026: 61 consultas simultâneas autenticadas à API produziram 60 respostas 200 e 1 resposta 429.
- Auditoria confirmada em 19/12/2026: `auditoria_seguranca` contém `SELAR_CAPSULA=SUCESSO` e `EXCLUIR_CAPSULA=SUCESSO`. Tentativas negadas e abertura bem-sucedida continuam pendentes.
- Pendências: limites de requisição/falha fechada e plano de rollback.

## Fase atual e ponto de parada

- Fase: P1 — segurança e confiabilidade.
- Concluído: revogação por exclusão, desativação sem exclusão, CORS/HTTPS/CSP, rate limiting por UID e auditoria de selar/excluir.
- Próxima etapa: confirmar auditoria de tentativas negadas e abertura bem-sucedida das cápsulas.
- Não realizado: alterações de código, alteração de variáveis do Railway, testes em produção ou alteração de usuários reais.


## Validação de preparação (18/12/2026)

GitHub Actions: [execução 50368108524](https://github.com/lukaszwx/Kiwi/actions/runs/50368108524). Código de implantação aprovado com 92 testes Java, zero falhas, zero erros; build Docker e Next.js aprovados; TypeScript e Playwright (modos local e remoto) aprovados. Os testes do PostgreSQL temporário verificaram a execução separada de migrações, prontidão e as concessões da role restrita; não constituem validação dos serviços hospedados. Não ativar NEXT_PUBLIC_API_URL antes do smoke test de staging.
