# Segurança e critérios de lançamento

## Obrigatório
- Validar tokens do Firebase no backend; não confiar em IDs ou papéis enviados pelo navegador.
- Autorizar por recurso; negar por padrão; separar administração, visitante e usuário. MFA para administradores.
- Rate limiting, testes de acesso indevido e alterações de parâmetros.
- Validação por DTOs, ORM com parâmetros, codificação de saída e sanitização de conteúdo.
- CSRF conforme estratégia de sessão, CORS restrito à origem correta, CSP testada, cookies seguros quando usados.
- Banco e storage privados; credenciais fora do Git, privilégios mínimos, backups e auditoria.
- Não armazenar senha em PostgreSQL. Não registrar tokens ou segredos.
- Limitar arquivos, dimensões, quantidade e tipo real; impedir SVG ativo, ZIP bomb, EXIF GPS, PDF malicioso e abuso de storage.
- Separar credenciais e ambientes. Revisão de dependências e testes de segurança.
- Idempotência em operações sensíveis. Desfazer ações reversíveis e confirmar ações destrutivas.

## Privacidade e lançamento
Revisar a política de privacidade, termos, cookies/consentimento quando necessário, coleta mínima, embeds, analytics, direitos autorais e identificação do responsável. Política de reembolso quando houver vendas. Acessibilidade e revisão jurídica conforme o escopo real.

## Estado atual
Spring Security permite GET /api/v1/saude publicamente e exige ID token Firebase nas rotas privadas existentes. A verificação usa RS256, chaves públicas oficiais e claims validados no servidor. O backend já aplica estado ATIVO, autorização central, CORS, limites por UID e auditoria de favoritos. A verificação administrativa de revogação pode ser ativada por Firebase Admin/ADC. Políticas de storage, MFA, autorização completa de módulos futuros e implantação real continuam pendentes. Nenhum perfil no navegador confere acesso às rotas privadas. Não use esta base como atestado de segurança de produção.

## Configuração do Firebase Authentication (prévia)
- E-mail/senha e Google habilitados conforme confirmação do responsável. O domínio da Vercel foi conferido no retorno público da configuração Firebase. Autorizar apenas domínios usados nos testes.
- Política mínima de senha configurada para 12 caracteres e proteção contra enumeração de e-mail confirmadas pelo responsável; o frontend também exige pelo menos 12 caracteres no cadastro.
- Não habilitar Firestore ou Storage até preparar suas regras. Não publicar chaves de conta de serviço.
- Validar cadastro, confirmação de e-mail, redefinição de senha, acesso com Google e saída com contas de teste antes do lançamento.
- A sessão de identidade permanece na aba. Não usar dados do perfil como prova de autorização. Os salvos locais contêm apenas IDs de universos públicos, compartilhados no navegador, sem UID, tokens, dados privados ou acesso ao banco.
- Os favoritos autenticados são vinculados ao UID do token Firebase e persistidos em tabela própria no PostgreSQL. O backend valida os IDs permitidos e não confia em UID, usuário ou papel enviados pelo navegador. Os salvos da conta são mantidos em memória no Backstage, separados por sessão, sem cópia nem importação automática do armazenamento público. Sem API configurada, os salvos são somente locais e públicos; com API configurada, alterações e Desfazer dependem de confirmação do servidor.
- Contas suspensas ou excluídas são negadas pelo estado `usuarios.status` antes de operar favoritos. O perfil producao exige `FIREBASE_ADMIN_REVOGACAO=true` e credencial gerenciada via ADC ou secret exclusivo da API.
- `/api/v1/favoritos` aplica limite por UID: 60 leituras e 30 alterações por minuto. O excesso retorna 429 e `Retry-After`.
- Eventos de segurança de favoritos são gravados em `auditoria_seguranca`, sem tokens ou senhas.

## Pendências externas e funcionais

- Manter a credencial administrativa do Firebase somente no serviço da API e revisar periodicamente sua permissão mínima.
- Desativação sem exclusão foi validada em staging com conta temporária; revogação por exclusão também foi confirmada.
- Separar roles de migração e runtime no PostgreSQL.
- Configurar Neon/Railway, PostgreSQL com TLS, secrets, HTTPS, backup e rollback.
- CORS/HTTPS/CSP do staging confirmados com origem oficial permitida e origem externa negada. Executar smoke test real em produção.
- Executar o build Docker em ambiente com Docker.
- Implementar MFA administrativo e autorização completa por proprietário/papel.
- Completar auditoria de tentativas negadas e abertura das cápsulas, observabilidade, rate limiting distribuído e testes de abuso. Selar/excluir já registram sucesso; o limite atual vale por instância, com expiração e limpeza dos contadores ociosos.
- Implantar somente após o smoke test e a revisão dos resultados pendentes.

## Implantação protegida

O perfil de produção exige a verificação TLS completa do PostgreSQL, proíbe Flyway no processo HTTP e valida a role de runtime antes de iniciar. A tarefa de migração usa credenciais próprias; o script de privilégios não permite promoção de contas pelo runtime. Veja [implantação](implantacao.md). A eficácia real ainda depende dos testes em staging.
