# Kiwi

Marca independente de cultura, arte, música, design e tecnologia.

## v0.1 — Fundação e prévia editorial

- Frontend Next.js, TypeScript e GSAP, com oito artes originais e ícones Kiwi em SVG.
- Página inicial cinematográfica, responsiva, navegação, busca de módulos e Backstage com área de conta, perfil e salvos locais.
- Três ferramentas locais: paleta, contraste e gradiente.
- Backend Java 25, Spring Boot, Spring Security, PostgreSQL e Flyway.
- A API expõe uma rota pública de saúde e uma rota de identidade que exige ID token Firebase. Demais rotas estão fechadas.
- Backstage usa Firebase Auth para a fase de testes de conta (Google, e-mail/senha, confirmação, recuperação e nome de exibição); curadoria musical e painel administrativo ainda não são serviços completos. O Java verifica ID tokens nas rotas autenticadas de identidade e favoritos; módulos de usuário e administração continuam bloqueados.
- Os favoritos ficam no armazenamento local sem conta e podem ser sincronizados pelo endpoint autenticado `/api/v1/favoritos` quando `NEXT_PUBLIC_API_URL` aponta para o Java.
- Em produção, habilite `FIREBASE_ADMIN_REVOGACAO=true` e configure `GOOGLE_APPLICATION_CREDENTIALS`/ADC. Essa opção verifica revogação e desativação da conta em cada token.
- Todas as senhas e credenciais reais devem ficar fora do Git.

## Executar o frontend

```sh
cd frontend
npm ci
# Copie .env.example para .env.local e configure o app Web do Firebase.
npm run dev
```

Abra http://localhost:3000. Use `npm run verificar` para verificar TypeScript e `npm run build` para gerar a versão de produção.

## Executar o backend

Requisitos: JDK 25, Maven, Docker (opcional para o PostgreSQL local).

Defina `BANCO_SENHA` no ambiente com uma senha forte e execute `docker compose up -d` na raiz.
Configure as variáveis BANCO_URL, BANCO_USUARIO e BANCO_SENHA conforme o ambiente; consulte `.env.example`. Configure também FIREBASE_PROJETO_ID com o identificador do projeto de autenticação. Sem ele, a rota de identidade nega todos os tokens.
Não use credenciais locais em produção. Para Neon, configure a URL JDBC com TLS conforme o provedor.

```sh
cd backend
mvn verify
mvn spring-boot:run
```

A suíte usa um PostgreSQL 17 temporário, sem Docker ou credenciais de produção. Execute os testes com o JDK 25 completo e um usuário sem privilégios de administrador do sistema.

A rota `GET /api/v1/saude` verifica se a API está respondendo. `GET /api/v1/identidade` valida o ID token recebido no cabeçalho Authorization Bearer e retorna somente UID e estado da verificação de e-mail. Não confere papel ou autorização para outros recursos. A conexão a uma instância PostgreSQL é necessária para iniciar a aplicação completa.

Os salvos de universos públicos funcionam no armazenamento local do navegador; não estão vinculados ao UID e não devem ser tratados como dados privados ou sincronizados.

## Documentação

- [Requisitos](docs/requisitos.md)
- [Arquitetura e contratos](docs/arquitetura.md)
- [Segurança](docs/seguranca.md)
- [Testes do backend](docs/testes-backend.md)
- [Design system](docs/design-system.md)
- [Kanban e versões](docs/kanban.md)

## Publicação

Frontend: projeto Vercel com diretório raiz `frontend`. Backend: serviço Docker Java separado no Railway, com banco Neon PostgreSQL e variáveis secretas no provedor. Consulte [implantação](docs/implantacao.md). A autenticação nesta prévia é exclusiva para testes de identidade; não libere funções privadas nem abra o lançamento público antes dos testes de revogação, autorização granular, proteção contra abuso e revisão das políticas definitivas.

## Pendências antes da implantação

- Fornecer credencial administrativa Firebase real via ADC e habilitar `FIREBASE_ADMIN_REVOGACAO=true`.
- Concluir o teste controlado de abertura após o prazo.
- Definir uma origem HTTPS real em `KIWI_FRONTEND_ORIGEM` e testar CORS.
- Executar o build Docker em ambiente com Docker disponível.
- Testar revogação, desativação, comportamento sem chave, rate limiting, auditoria e falha fechada em staging.
- Completar autorização por proprietário/papel dos módulos privados e MFA administrativo.
- Confirmar backups/restauração, observabilidade, rollback e smoke test HTTPS.
- Confirmar o procedimento operacional de recuperação e rotação da chave das cápsulas.
- Validar o dock móvel refinado em Android, iOS e navegadores físicos reais.

## Idioma do código

Nomes próprios de classes, métodos, pacotes, variáveis, mensagens, comentários e documentação em português, sem acentos nos identificadores. APIs de bibliotecas mantêm o idioma original.
