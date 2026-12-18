# AGENTS.md - instrucoes do projeto Kiwi

## Objetivo

A Kiwi e uma marca independente de cultura, arte, musica, design e tecnologia.
O projeto usa Next.js no frontend, Spring Boot no backend e PostgreSQL como banco.

## Idioma

- Escrever nomes de codigo, mensagens, comentarios e documentacao em portugues sem acentos em identificadores.
- APIs externas continuam com os nomes originais.
- Responder ao usuario em portugues brasileiro.

## Regras de desenvolvimento

- Preservar as decisoes registradas em CONTEXTO.md e ROADMAP.md.
- Nao reconstruir funcionalidades ja implementadas.
- Continuar o desenvolvimento pela proxima etapa marcada como pendente no ROADMAP.
- Nao adicionar autenticacao simulada como autenticacao real.
- Manter todo o segredo fora do Git e dos arquivos versionados.
- Nao confiar em UID, papel ou propriedade recebidos pelo navegador.
- Validar permissao no backend; o frontend nunca decide autorizacao.
- Preferir nomes, DTOs, erros e contratos em portugues.

## Estrutura

- `frontend/`: Next.js, React, TypeScript e Playwright.
- `backend/`: Java 21, Spring Boot, Spring Security, JPA e Flyway.
- `docs/`: arquitetura, requisitos, seguranca, testes e plano de entregas.
- `compose.yaml`: PostgreSQL local.

## Validacoes

- Frontend: `cd frontend && npm ci && npm run verificar && npm run build`.
- Backend: `cd backend && mvn clean verify`.
- E2E: `cd frontend && npx playwright install chromium && npm run test:e2e`.

Uma entrega nao esta concluida sem registrar os testes e atualizar a documentacao relacionada.
