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
Spring Security nega qualquer rota que não seja GET /api/v1/saude. Nenhuma gravação é oferecida pelo backend. O Backstage envia dados diretamente ao Firebase Authentication, apenas para testes de identidade. Validação de tokens no Java, mecanismo de autorização, políticas de storage, CORS, rate limiting e auditoria continuam pendentes. Nenhum perfil no navegador confere acesso às rotas privadas. Não use esta base como atestado de segurança de produção.

## Configuração do Firebase Authentication (prévia)
- No console, habilitar e-mail/senha, opcionalmente Google, e autorizar apenas domínios usados nos testes.
- Ativar proteção contra enumeração de e-mail e definir política de senha obrigatória com comprimento mínimo de 12 caracteres (o frontend sozinho não garante a política).
- Não habilitar Firestore ou Storage até preparar suas regras. Não publicar chaves de conta de serviço.
- Validar cadastro, confirmação de e-mail, redefinição de senha, acesso com Google e saída com contas de teste antes do lançamento.
- A sessão de identidade permanece na aba. Não usar dados do perfil como prova de autorização.
