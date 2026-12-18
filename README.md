# Kiwi

Marca independente de cultura, arte, música, design e tecnologia.

## v0.1 — Fundação e prévia editorial

- Frontend Next.js, TypeScript e GSAP, com oito artes originais e ícones Kiwi em SVG.
- Página inicial cinematográfica, responsiva, navegação, busca de módulos e Backstage.
- Três ferramentas locais: paleta, contraste e gradiente.
- Backend Java 21, Spring Boot, Spring Security, PostgreSQL e Flyway.
- A API expõe somente uma rota pública de saúde. Demais rotas estão fechadas.
- Backstage usa Firebase Auth para a fase de testes de conta; curadoria musical e painel administrativo ainda não são serviços completos. O acesso privado pelo Java continua bloqueado.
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

Requisitos: JDK 21, Maven, Docker (opcional para o PostgreSQL local).

Defina `BANCO_SENHA` no ambiente com uma senha forte e execute `docker compose up -d` na raiz.
Configure as variáveis BANCO_URL, BANCO_USUARIO e BANCO_SENHA conforme o ambiente; consulte `.env.example`.
Não use credenciais locais em produção. Para Neon, configure a URL JDBC com TLS conforme o provedor.

```sh
cd backend
mvn verify
mvn spring-boot:run
```

A suíte usa um PostgreSQL 17 temporário, sem Docker ou credenciais de produção. Execute os testes com o JDK 21 completo e um usuário sem privilégios de administrador do sistema.

A rota `GET /api/v1/saude` verifica se a API está respondendo. A conexão a uma instância PostgreSQL é necessária para iniciar a aplicação completa.

## Documentação

- [Requisitos](docs/requisitos.md)
- [Arquitetura e contratos](docs/arquitetura.md)
- [Segurança](docs/seguranca.md)
- [Testes do backend](docs/testes-backend.md)
- [Design system](docs/design-system.md)
- [Kanban e versões](docs/kanban.md)

## Publicação

Frontend: projeto Vercel com diretório raiz `frontend`. Backend: serviço Java separado (Railway como candidato), variáveis secretas configuradas no provedor. A autenticação nesta prévia é exclusiva para testes de identidade; não libere funções privadas nem abra o lançamento público antes da validação de tokens, revisão de autorização e políticas definitivas.

## Idioma do código

Nomes próprios de classes, métodos, pacotes, variáveis, mensagens, comentários e documentação em português, sem acentos nos identificadores. APIs de bibliotecas mantêm o idioma original.
