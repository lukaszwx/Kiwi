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
Spring Security nega qualquer rota que não seja GET /api/v1/saude. Nenhuma gravação é oferecida pelo backend; autenticação real, mecanismo de autorização, políticas de storage, CORS, rate limiting e auditoria ainda serão implementados. O formulário Backstage é uma prévia sem envio de dados. Não use esta base como atestado de segurança de produção.
