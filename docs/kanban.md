# Kanban Kiwi

## Definido
- [x] Conceito, público, marca e direção de arte
- [x] Logotipo conceitual e acervo inicial
- [x] Requisitos, microinterações e arquitetura
- [x] Stack, padrões de código e contratos preliminares
- [x] Wireframes Home e Backstage

## Em revisão — v0.1
- [x] Estrutura Next.js e Spring Boot
- [x] Design system preliminar e ícones vetoriais
- [x] Home e navegação responsivas
- [x] Backstage visual e integração do SDK de identidade Firebase (teste com respostas simuladas)
- [x] Habilitar provedores no console e testar login real controlado por e-mail/senha
- [x] Verificação criptográfica de ID tokens no Java; testes locais e com token Firebase real
- [x] Testar Google, confirmação e recuperação de e-mail em navegador real (confirmados pelo responsável)
- [x] Backstage autenticado com edição de nome, configurações de conta, navegação responsiva e salvos locais
- [x] Corrigir política de senha mínima no Firebase (mínimo confirmado em 12 caracteres)
- [x] Favoritos por usuário sincronizados pelo Java/PostgreSQL
  - ✅ Concluído em 18/12/2026: migração V2, favoritos por UID, endpoints GET/PUT/DELETE, fallback local e testes de banco/segurança.
- [ ] Cápsula do tempo privada
  - ✅ Código, migração V4, chave válida, grants mínimos e deploy da API no staging validados em 19/12/2026.
  - ✅ Smoke test real aprovado: autenticação, selar, listar, isolamento entre UIDs, conflito, não abrir antes do prazo e exclusão.
  - ✅ Abertura após prazo e comportamento sem chave validados em testes controlados.
  - ⚠️ Pendente: revogação/desativação, auditoria/rate limiting, CORS completo e rollback.
- [ ] Revogação real em staging/produção, autorização por recurso completa, proteção contra abuso e implantação do backend
  - ✅ Código preparado: Firebase Admin/ADC, status ATIVO, papel ADMIN, rate limit por UID, auditoria V3 e validação de produção.
  - ✅ Staging atualizado com o commit atual, V4 aplicada, chave válida e smoke test de cápsulas aprovado.
  - ✅ Revogação por exclusão confirmada no staging com conta temporária.
  - ✅ CORS/HTTPS/CSP do staging confirmados.
  - ✅ Rate limiting por UID confirmado no staging.
  - ✅ Auditoria de selar/excluir confirmada no staging.
  - ⚠️ Pendente externo: desativação sem exclusão, auditoria de tentativas negadas/abertura, build Docker local e implantação final.
  - ⚠️ Pendente funcional: MFA administrativo, auditoria administrativa completa, autorização por proprietário/papel e testes de revogação em staging.
- [x] Três ferramentas de cor locais
- [x] API de saúde e migração inicial
- [x] Dock móvel refinado em 19/12/2026
  - ✅ Cápsula de 76 px, Início central, recolhimento dos itens externos, glassmorphism, toque e acessibilidade.
  - ✅ Rolar rápido/lento, retorno ao topo, busca, menu e toque prolongado validados em Playwright.
  - ⚠️ Revisão em Android, iOS e dispositivos físicos reais ainda pendente.
- [ ] Integração e revisão visual em dispositivos reais

## Backlog
- [ ] v0.2 — Refinar Home e navegação cinematográfica; vetor final do lettering.
- [ ] v0.3 — Autenticação Firebase, perfis, autorização, favoritos e MFA admin.
- [ ] v0.4 — Discover completo, categorias e pesquisa.
- [ ] v0.5 — Radio com curadoria e integração autorizada.
- [ ] v0.6 — Tools, imagens e QR Code.
- [ ] v0.7 — Collections, arquivos e cotas.
- [ ] v0.8 — Administração, agendamento e auditoria.
- [ ] v0.9 — Testes E2E, segurança, acessibilidade, desempenho, LGPD e direitos.
- [ ] v1.0 — Lançamento público.

Cada entrega precisa de critérios de aceitação, teste e revisão. Nenhuma funcionalidade sensível é publicada sem autorização e testes.
