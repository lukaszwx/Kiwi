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
Spring Security permite GET /api/v1/saude publicamente e GET /api/v1/identidade exclusivamente com ID token Firebase válido. A verificação usa RS256, chaves públicas oficiais e claims validados no servidor, sem chave administrativa. Nenhuma gravação é oferecida pelo backend. O Backstage envia dados diretamente ao Firebase Authentication, apenas para testes de identidade. A validação criptográfica não verifica a revogação ou desativação da conta em tempo real: antes de operações sensíveis será necessário integrar a verificação administrativa (ADC/credencial gerenciada), além de autorização por recurso. Políticas de storage, CORS, rate limiting e auditoria continuam pendentes. Nenhum perfil no navegador confere acesso às rotas privadas. Não use esta base como atestado de segurança de produção.

## Configuração do Firebase Authentication (prévia)
- E-mail/senha e Google habilitados conforme confirmação do responsável. O domínio da Vercel foi conferido no retorno público da configuração Firebase. Autorizar apenas domínios usados nos testes.
- Ativar proteção contra enumeração de e-mail e definir política de senha obrigatória com comprimento mínimo de 12 caracteres (o frontend sozinho não garante a política). Em consulta à API de política de senha, o modo retornou ENFORCE, porém o mínimo permaneceu 6. Um cadastro temporário com 8 caracteres foi aceito e a conta excluída. A configuração precisa ser corrigida e retestada antes de abrir cadastros ao público.
- Não habilitar Firestore ou Storage até preparar suas regras. Não publicar chaves de conta de serviço.
- Validar cadastro, confirmação de e-mail, redefinição de senha, acesso com Google e saída com contas de teste antes do lançamento.
- A sessão de identidade permanece na aba. Não usar dados do perfil como prova de autorização. Os salvos locais contêm apenas IDs de universos públicos, compartilhados no navegador, sem UID, tokens, dados privados ou acesso ao banco.
