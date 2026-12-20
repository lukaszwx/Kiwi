# Prévia de autenticação — testes em navegador

A configuração pública do app web é fornecida por `frontend/.env.local` no ambiente local ou por variáveis de build da Vercel. Não faça commit desse arquivo.

Verificações locais executadas com TypeScript, build de produção Next.js e Chromium:
- 4 testes de navegação e ferramentas.
- 3 testes de autenticação: credenciais inválidas, recuperação com feedback genérico, senha de cadastro curta.
- 7 testes aprovados; as chamadas de login inválido e recuperação usam respostas simuladas da API Firebase. Nenhuma conta criada ou mensagem real enviada.

Para repetir: `npm run verificar`, `npm run build`, `npm run test:e2e` no frontend, com o browser Playwright instalado (ou `CHROMIUM_CAMINHO` apontando para Chromium compatível). Os testes de identidade exigem configuração web válida durante o build, mas não precisam de uma conta real.

Em teste adicional, o responsável confirmou os métodos e-mail/senha e Google habilitados; a consulta à configuração pública confirmou o domínio da Vercel. Cadastro e login reais por e-mail/senha passaram usando uma conta temporária de domínio reservado, sem envio de e-mail; a conta foi excluída em seguida. O token real foi aceito pelo Java. Consulte [testes do backend](testes-backend.md).

O responsável confirmou o acesso com Google, cadastro com e-mail, confirmação de endereço e recuperação de senha, incluindo novo login após redefinição. A saída foi testada no navegador com identidade simulada. A alteração real do nome de exibição foi testada com uma conta temporária e conferida via consulta ao Firebase; a conta foi removida. A consulta de política retornou modo ENFORCE e comprimento mínimo de 6, não 12, e a criação direta de conta com 8 caracteres foi aceita. Essa segunda conta temporária também foi removida.

Em atualização posterior, o responsável confirmou a configuração mínima de senha para 12 caracteres e a proteção contra enumeração de e-mail. Essas políticas já ficam exigidas no frontend e devem ser revalidadas em cada ambiente real.

Na versão Backstage, mais 5 testes de navegador passaram, totalizando 12: painel autenticado e navegação, persistência e desfazer de salvos, edição de perfil e recuperação simuladas, saída no mobile sem overflow, e salvos locais pela Home. Os testes de interface simulam o provedor, sem disparar e-mails.

A etapa de favoritos autenticados cobre migração PostgreSQL, restrição aos universos conhecidos, exclusão em cascata e exigência de autenticação Bearer no backend. A interface mantém os salvos públicos em modo local quando a API não está configurada. Quando `NEXT_PUBLIC_API_URL` for configurada, o Backstage consulta exclusivamente os favoritos da identidade atual, não mistura contas nem importa salvos públicos automaticamente.

## Resultado da execução em 18/12/2026

- TypeScript sem erros.
- Build de produção Next.js aprovado.
- Playwright: 6 testes aprovados e 6 testes bloqueados pela ausência de configuração Firebase válida no ambiente.
- Foram aprovados navegação, ferramentas locais, cadastro curto e salvamento público sem conta.
- Os testes autenticados continuam dependendo de configuração real ou simulada completa do Firebase.

Pendências: implementar autorização completa de módulos privados, MFA, proteção contra abuso e implantação. Revogação por exclusão e desativação foram confirmadas no staging; o Java já cobre identidade, estado da conta, favoritos autenticados e auditoria básica; os demais módulos privados continuam fechados. A prévia não está pronta para o lançamento público.

## Pendências externas registradas

- Desativação sem exclusão e revogação por exclusão confirmadas no staging: login inicial HTTP 200, desativação aprovada, token antigo HTTP 401 e conta temporária excluída. Manter validação em produção fora do escopo atual.
- Provisionar Neon/Railway e secrets de ambiente.
- Executar o build Docker em ambiente com Docker.
- Testar CORS, HTTPS, 429/`Retry-After`, auditoria e falha fechada em staging.
- Executar backup/restauração e rollback.
- Completar MFA administrativo e autorização por proprietário/papel.

## Configuração da prévia Vercel (18/12/2026)

O aviso de acesso não configurado na branch `lukaszwx-continuar-desenvolvimento-kiwi` ocorria porque as seis variáveis públicas `NEXT_PUBLIC_FIREBASE_*` estavam cadastradas somente no ambiente Production da Vercel. Foram cadastradas também em Preview, com escopo específico desta branch, sem alterar Production nem gravar os valores no repositório.

O Next.js incorpora essas variáveis no build: após mudar a configuração, é necessário gerar um novo deployment. Para autenticação com Google, o domínio estável da prévia também deve constar em Firebase Authentication > Configurações > Domínios autorizados. Não utilize credenciais administrativas no frontend. Os testes de autenticação antes bloqueados precisam ser repetidos no novo ambiente.

## Revisão de integração no endereço oficial

O CI passou a executar os testes de navegador com configuração fictícia e requisições interceptadas, tanto no modo local como no modo remoto. Foi incluído teste de troca de contas, isolamento de salvos públicos, alteração recusada e Desfazer remoto. Resultado confirmado: 12 testes aprovados no modo local e 12 no remoto, com um teste específico do outro modo ignorado em cada execução. [Execução no GitHub Actions](https://github.com/lukaszwx/Kiwi/actions/runs/50365884843). Os testes não acessam usuários ou banco reais. A Vercel de produção mantém `kiwi-seven-mu.vercel.app`; nenhum domínio adicional é necessário para esse endereço.
