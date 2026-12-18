# Prévia de autenticação — testes em navegador

A configuração pública do app web é fornecida por `frontend/.env.local` no ambiente local ou por variáveis de build da Vercel. Não faça commit desse arquivo.

Verificações locais executadas com TypeScript, build de produção Next.js e Chromium:
- 4 testes de navegação e ferramentas.
- 3 testes de autenticação: credenciais inválidas, recuperação com feedback genérico, senha de cadastro curta.
- 7 testes aprovados; as chamadas de login inválido e recuperação usam respostas simuladas da API Firebase. Nenhuma conta criada ou mensagem real enviada.

Para repetir: `npm run verificar`, `npm run build`, `npm run test:e2e` no frontend, com o browser Playwright instalado (ou `CHROMIUM_CAMINHO` apontando para Chromium compatível). Os testes de identidade exigem configuração web válida durante o build, mas não precisam de uma conta real.

Em teste adicional, o responsável confirmou os métodos e-mail/senha e Google habilitados; a consulta à configuração pública confirmou o domínio da Vercel. Cadastro e login reais por e-mail/senha passaram usando uma conta temporária de domínio reservado, sem envio de e-mail; a conta foi excluída em seguida. O token real foi aceito pelo Java. Consulte [testes do backend](testes-backend.md).

O responsável confirmou o acesso com Google, cadastro com e-mail, confirmação de endereço e recuperação de senha, incluindo novo login após redefinição. A saída foi testada no navegador com identidade simulada. A alteração real do nome de exibição foi testada com uma conta temporária e conferida via consulta ao Firebase; a conta foi removida. A consulta de política retornou modo ENFORCE e comprimento mínimo de 6, não 12, e a criação direta de conta com 8 caracteres foi aceita. Essa segunda conta temporária também foi removida.

Na versão Backstage, mais 5 testes de navegador passaram, totalizando 12: painel autenticado e navegação, persistência e desfazer de salvos, edição de perfil e recuperação simuladas, saída no mobile sem overflow, e salvos locais pela Home. Os testes de interface simulam o provedor, sem disparar e-mails.

Pendências: corrigir e retestar política mínima no Firebase, confirmar proteção contra enumeração, revogação de tokens, autorização de negócio e proteção contra abuso. O Java libera somente identidade autenticada; os demais módulos privados continuam fechados. O backend não está implantado. A prévia não está pronta para o lançamento público.
