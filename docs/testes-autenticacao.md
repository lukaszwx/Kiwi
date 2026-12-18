# Prévia de autenticação — testes em navegador

A configuração pública do app web é fornecida por `frontend/.env.local` no ambiente local ou por variáveis de build da Vercel. Não faça commit desse arquivo.

Verificações locais executadas com TypeScript, build de produção Next.js e Chromium:
- 4 testes de navegação e ferramentas.
- 3 testes de autenticação: credenciais inválidas, recuperação com feedback genérico, senha de cadastro curta.
- 7 testes aprovados; as chamadas de login inválido e recuperação usam respostas simuladas da API Firebase. Nenhuma conta criada ou mensagem real enviada.

Para repetir: `npm run verificar`, `npm run build`, `npm run test:e2e` no frontend, com o browser Playwright instalado (ou `CHROMIUM_CAMINHO` apontando para Chromium compatível). Os testes de identidade exigem configuração web válida durante o build, mas não precisam de uma conta real.

Em teste adicional, o responsável confirmou os métodos e-mail/senha e Google habilitados; a consulta à configuração pública confirmou o domínio da Vercel. Cadastro e login reais por e-mail/senha passaram usando uma conta temporária de domínio reservado, sem envio de e-mail; a conta foi excluída em seguida. O token real foi aceito pelo Java. Consulte [testes do backend](testes-backend.md).

Pendências: verificar política de senha no console, recuperação e confirmação de e-mail reais, acesso com Google, saída em navegador, revogação de tokens, autorização de negócio e proteção contra abuso. O Java libera somente identidade autenticada; os demais módulos privados continuam fechados. O backend não está implantado. A prévia não está pronta para o lançamento público.
