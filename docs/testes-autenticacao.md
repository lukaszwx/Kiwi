# Prévia de autenticação — testes em navegador

A configuração pública do app web é fornecida por `frontend/.env.local` no ambiente local ou por variáveis de build da Vercel. Não faça commit desse arquivo.

Verificações locais executadas com TypeScript, build de produção Next.js e Chromium:
- 4 testes de navegação e ferramentas.
- 3 testes de autenticação: credenciais inválidas, recuperação com feedback genérico, senha de cadastro curta.
- 7 testes aprovados; as chamadas de login inválido e recuperação usam respostas simuladas da API Firebase. Nenhuma conta criada ou mensagem real enviada.

Para repetir: `npm run verificar`, `npm run build`, `npm run test:e2e` no frontend, com o browser Playwright instalado (ou `CHROMIUM_CAMINHO` apontando para Chromium compatível). Os testes de identidade exigem configuração web válida durante o build, mas não precisam de uma conta real.

Pendências: confirmar os métodos de login habilitados, senha mínima imposta pelo provedor, domínio autorizado, cadastro real com e-mail de teste, recuperação, Google, confirmação de endereço, saída e proteção contra abuso. O Java ainda bloqueia todas as rotas privadas; sua validação de token e autorização serão implementadas e testadas separadamente. A prévia não está pronta para o lançamento público.
