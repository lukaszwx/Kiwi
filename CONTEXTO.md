# Kiwi — contexto mestre do projeto

> Documento de continuidade para desenvolvimento. Atualizado em 18/12/2026.
> Use este arquivo antes de alterar código. Ele separa o que está implementado no repositório, o que foi relatado como configurado externamente e o que ainda precisa ser validado. Não trate uma variável criada no provedor como prova de que a funcionalidade está implantada e operacional.

## 1. Visão do produto

Kiwi é uma marca independente e um ecossistema criativo que reúne cultura, arte, música, design e tecnologia. A intenção é começar com uma experiência digital editorial e evoluir para produtos, ferramentas, experiências e iniciativas próprias.

A Kiwi não deve ser reduzida a uma loja ou a um único aplicativo. Possíveis frentes discutidas:
- **Kiwi Studio:** design, criação e projetos.
- **Kiwi Labs:** experimentação e tecnologia.
- **Kiwi Software:** produtos digitais.
- **Kiwi Games:** jogos e experiências interativas.
- **Kiwi Objects:** objetos e produtos físicos.
- **Kiwi Sport:** vestuário, esporte e acessórios.

O início é gratuito, com foco na identidade, na experiência e na construção de público, sem depender de monetização imediata.

## 2. Identidade visual e direção criativa

- Nome: **kiwi**.
- Cor principal: verde kiwi **#8DB600**.
- Linguagem: minimalista, experimental, urbana e cinematográfica, com elementos orgânicos.
- Referências visuais: sementes pretas, formas da fruta, vidro translúcido, luz/refração, superfícies polidas, composição editorial e animações fluidas.
- A identidade deve ser autoral. Evitar que a linha esportiva pareça uma imitação de marcas esportivas existentes.
- Direção preferida para a assinatura esportiva: três sementes, nome Kiwi e um complemento visual/textual abaixo.
- Já foram exploradas propostas de logo, ícones vetoriais, artes originais, aplicações em roupas e conceito visual de cápsula do tempo.
- A paleta e os elementos de marca devem permanecer consistentes entre site, Backstage, ferramentas e produtos físicos.

## 3. Experiência e módulos planejados

| Módulo | Objetivo | Situação |
|---|---|---|
| Home | Apresentação editorial e cinematográfica da Kiwi | Implementada na prévia |
| Discover | Descobertas, publicações, categorias, pesquisa e compartilhamento | Estrutura/ideia; módulo completo pendente |
| Radio | Curadoria musical e integrações autorizadas | Não é um serviço completo |
| Tools | Ferramentas criativas | Três ferramentas locais de cor implementadas; outras pendentes |
| Collections | Coleções, arte, wallpapers e downloads | Planejado; módulo completo pendente |
| Backstage | Conta, perfil, salvos, cápsulas e notificações | Interface e parte das integrações implementadas |
| About | História e identidade da Kiwi | Página/experiência inicial |
| Admin | Gestão de conteúdo, agendamento, métricas e auditoria | Planejado; não liberar como funcionalidade pronta |

## 4. Stack e arquitetura

### Frontend
- Next.js e React.
- TypeScript.
- GSAP para animações.
- CSS e SVGs autorais.
- Firebase Authentication no cliente.
- Vercel para hospedagem da interface.

### Backend
- Java 25.
- Spring Boot.
- Spring Security e validação de ID tokens Firebase.
- JDBC/JdbcTemplate e serviços de domínio.
- Maven e Flyway.
- Railway como hospedagem da API Java.

### Dados e identidade
- PostgreSQL 17, com Neon como provedor de banco.
- Firebase Authentication para identidade (Google e e-mail/senha).
- O UID autenticado vem do token validado no backend; o frontend não define identidade nem papel.
- Banco e armazenamento devem permanecer privados. Segredos nunca devem entrar no Git.

### Princípios arquiteturais
- Frontend e backend implantados separadamente.
- Monólito modular no backend.
- Fluxo esperado: navegador → API → autenticação → autorização → serviço → repositório/SQL → PostgreSQL.
- Negar por padrão; validar propriedade e autorização no servidor.
- DTOs em português e identificadores em português sem acentos.
- Comentários e documentação em português sempre que possível; APIs de bibliotecas mantêm os nomes originais.
- Não confiar em dados do perfil, IDs ou papéis enviados pelo navegador.
- Não afirmar sucesso de uma operação antes da confirmação do servidor.

## 5. Base v0.1 e entregas anteriores

### Interface
- Estrutura Next.js/TypeScript criada.
- Home editorial responsiva e navegação implementadas.
- Design system preliminar, ícones Kiwi vetoriais e acervo de artes originais criados.
- Backstage com áreas de início, salvos e conta.
- Três ferramentas locais de cor: paleta, contraste e gradiente.
- Tema claro/escuro persistido localmente e parte das microinterações da v0.2 implementadas no código.
- Navegação móvel/dock, busca e menu expansíveis, barra de progresso e transições foram trabalhados na evolução visual.
- Em 19/12/2026, o dock móvel foi refinado no commit `52eeca99b435254acbc086c3644b3fd001ffe9ac`: compactação real em cápsula de 76 px, Início centralizado, itens externos recolhidos com transform/opacidade, curva `cubic-bezier(.22,1,.36,1)`, blur/sombra verde, toque 0.92, atraso de 350 ms e expansão imediata no topo.
- Os itens invisíveis no estado compacto recebem `aria-hidden`, `tabIndex=-1` e `pointer-events:none`; o painel de busca, o menu e o toque prolongado continuam preservados.
- Validação local do dock: TypeScript, build e 3 testes focados aprovados. A suíte E2E completa no modo remoto passou com 17 testes e 1 teste específico de salvos locais ignorado.
- A revisão em dispositivos físicos reais continua pendente; os testes atuais usam navegador headless em viewport móvel.

### Identidade e conta
- Firebase Authentication integrado ao frontend.
- Fluxos de Google, e-mail/senha, confirmação e recuperação foram configurados/testados anteriormente pelo responsável.
- Política mínima de senha de 12 caracteres foi confirmada.
- Perfil permite edição de nome de exibição.
- A API Java valida criptograficamente ID tokens Firebase.
- A rota de identidade retorna UID e estado de verificação de e-mail; isso não concede papel ou autorização de negócio.

### Favoritos
- Favoritos autenticados persistidos no PostgreSQL e vinculados ao UID validado.
- Endpoints GET, PUT e DELETE em `/api/v1/favoritos`.
- O backend limita os IDs de universos aceitos e valida a conta ativa.
- Salvos públicos locais são separados dos favoritos da conta; não devem ser mesclados automaticamente.
- Operações remotas só são consideradas concluídas após confirmação do servidor.
- Limite por UID e eventos de auditoria de segurança foram implementados no backend.

### Infraestrutura e testes anteriores
- Documentação anterior registra Railway para a API e serviço separado de migração, Neon PostgreSQL 17, role de runtime restrita e frontend Vercel.
- O documento de implantação registra um smoke test hospedado anterior e uma preparação de CI com 92 testes Java, TypeScript, build Next.js, Playwright e build Docker aprovados. Esses resultados são evidência histórica daquela revisão, não prova automática de que o estado atual da branch ou o novo módulo de cápsulas está em produção.
- O domínio público registrado para o frontend é `https://kiwi-seven-mu.vercel.app`.
- O domínio de staging registrado para a API é `https://kiwi-api-staging.up.railway.app`.
- O deploy de staging documentado anteriormente usava o commit `e97af9d44cea1777ab870362b47f5a158ee67b9b`; verificar o commit efetivamente ativo no Railway antes de presumir que ele contém o código mais recente de cápsulas.

## 6. v0.2 — Motion, Backstage e cápsula do tempo

### Experiência implementada no código
- Backstage inclui navegação para início, salvos, cápsula, notificações e conta.
- Há tema claro/escuro e elementos de movimento/feedback visual.
- O perfil pode exibir a foto de perfil fornecida pelo Google quando a URL corresponde ao domínio esperado; isso não equivale a upload próprio de avatar.
- O painel de cápsulas consulta a API e apresenta estados de carregamento, erro, disponibilidade e abertura.
- A aba de notificações apresenta avisos de ações e cápsulas prontas. Os avisos gerados por ações e dispensas são mantidos em estado da sessão/memória do componente; não são notificações persistentes no banco nem push.
- O frontend possui serviço para listar, selar, abrir e excluir cápsulas usando token Firebase e API Java.

### Regras funcionais da cápsula
- Uma cápsula por usuário por edição/ano UTC.
- Conteúdo planejado: três músicas e registros escritos (mensagem, memória e expectativa).
- A abertura é definida pelo backend/banco para 365 dias após o selamento; não confiar no relógio do navegador.
- O conteúdo não deve ser copiado para armazenamento local.
- O backend verifica UID, conta ativa, propriedade, edição e prazo.
- O conteúdo fechado não é selecionado para leitura antes da data de abertura.
- A exclusão deve continuar disponível mesmo se a chave de criptografia estiver ausente.
- Respostas privadas usam `Cache-Control: no-store`.

### Criptografia implementada no código
- Classe `CifraCapsula` usa **AES-256-GCM**, nonce aleatório de 12 bytes e tag de autenticação de 128 bits.
- A chave é lida de `KIWI_CAPSULA_CHAVE`, codificada em Base64 e deve representar exatamente 32 bytes.
- UID e UUID da cápsula são vinculados como dados autenticados adicionais (AAD), reduzindo risco de troca de ciphertext entre usuários/cápsulas.
- A chave não deve ser versionada, exibida em logs, enviada ao frontend ou compartilhada em conversas.
- Perder a chave pode tornar cápsulas já cifradas irrecuperáveis. Guardar backup seguro e restrito da chave antes de armazenar dados reais.
- Sem chave válida, a API deve manter cápsulas indisponíveis e falhar de forma fechada.

### Migração de banco
- Existe no repositório `backend/src/main/resources/db/migration/V4__capsulas_do_tempo.sql`.
- Cria `capsulas_tempo`, com usuário, edição, datas, conteúdo cifrado e restrição de uma cápsula por usuário/edição.
- A role de runtime recebe somente SELECT, INSERT e DELETE para essa tabela; não deve poder alterar o prazo de abertura.
- A migração precisa ser aplicada pela tarefa de migração com credenciais próprias; depois, reaplicar/verificar os grants de runtime.
- **Não marcar V4 como aplicada no banco hospedado sem consultar Flyway no Neon/staging.** A existência do arquivo no Git não comprova aplicação.

### Situação validada em 19/12/2026
- `KIWI_CAPSULA_CHAVE` está configurada no serviço `kiwi-api`, não na tarefa de migração nem na Vercel. A variável decodifica para exatamente 32 bytes.
- O responsável confirmou o backup seguro da chave. Não registrar o valor da chave em documentação, GitHub, issue, chat ou saída de terminal.
- A tarefa `kiwi-migracoes` foi implantada com o commit `c4e3ad198e9c0528b6098a85c7b1d048c4afa4ab`; os logs confirmaram a aplicação da V4 e o schema em versão 4.
- O script `permissoes-runtime.sql` foi aplicado com as credenciais do migrador. Os grants de `kiwi_runtime` para `capsulas_tempo` foram confirmados: SELECT, INSERT e DELETE, sem UPDATE ou TRUNCATE; a role permanece sem privilégios administrativos.
- O serviço `kiwi-api` foi implantado com o mesmo commit e iniciou com sucesso. Prontidão e saúde responderam HTTP 200; a rota de cápsulas sem token respondeu HTTP 401.
- O smoke test real criou duas contas temporárias, confirmou autenticação, selagem, listagem, isolamento entre UIDs, conflito da segunda cápsula, não abertura antes do prazo e exclusão. As contas temporárias foram removidas ao final.
- Em 19/12/2026, uma conta Firebase temporária foi excluída pelo próprio usuário e o staging respondeu HTTP 401 ao receber seu ID token. Isso confirmou revogação por exclusão.
- Em 19/12/2026, uma conta temporária foi desativada pelo teste controlado e o token antigo respondeu HTTP 401. A conta foi excluída ao final e nenhuma conta temporária permaneceu.
- O teste manteve o token em memória, não salvou credenciais e não alterou usuários reais.
- A suíte local completa passou com 98 testes, zero falhas e zero erros usando JDK 25.
- O teste controlado de abertura após prazo alterou a data no PostgreSQL temporário e confirmou o conteúdo após 365 dias.
- O teste unitário sem chave confirmou HTTP 503 em listar, selar e abrir; excluir permaneceu disponível.
- Os logs do deploy atual não registraram tokens, senhas, chave, ciphertext ou conteúdo privado de teste.
- Ainda faltam: auditoria de tentativas negadas e abertura bem-sucedida, autorização por recurso/MFA, backups, observabilidade, rollback e revisão dos limites/falha fechada.

## 7. Estado das notificações e uploads

### Notificações
**Já existe:** aba no Backstage; avisos de ações em sessão; aviso de cápsula pronta derivado da consulta à API; dispensar aviso com animação.

**Ainda falta:** persistência no banco por usuário, endpoints autenticados, leitura/não lida, histórico após logout/login, política de retenção, entrega confiável e testes de isolamento. Push/web push é uma etapa separada e opcional; não confundir com avisos internos atuais.

### Fotos e arquivos
**Já existe:** exibição controlada da foto de perfil do Google, quando disponível e validada pelo frontend.

**Ainda falta:** upload próprio de avatar, armazenamento privado, validação de tipo real/tamanho/dimensões, renomeação segura, remoção de metadados sensíveis (incluindo EXIF GPS), proteção contra SVG ativo e arquivos maliciosos, autorização por UID, cotas, exclusão/substituição e testes de abuso. Definir se o destino será Firebase Storage/Cloud Storage ou outro serviço antes de implementar. Nunca confiar apenas no MIME informado pelo navegador.

## 8. Pendências priorizadas

### P0 — Retomar e validar o que já foi escrito
- [x] Verificar branch/commit atual do GitHub e comparar com o commit efetivamente implantado no Railway.
- [x] Conferir variáveis do Railway sem revelar seus valores; confirmar `KIWI_CAPSULA_CHAVE` no serviço da API, não na tarefa de migração nem na Vercel.
- [x] Confirmar que a chave decodifica para 32 bytes; não imprimir a chave nem o conteúdo decodificado.
- [x] Confirmar backup seguro da chave.
- [x] Documentar procedimento de recuperação/rotação da chave.
- [x] Consultar `flyway_schema_history` no banco de staging e confirmar se V4 foi aplicada.
- [x] Executar a tarefa de migração com usuário de migração e aplicar V4.
- [x] Reaplicar/verificar privilégios mínimos da role `kiwi_runtime`.
- [x] Fazer deploy controlado da API com o código de cápsulas no commit atual.
- [x] Validar com contas de teste: autenticação, selar, listar, não abrir antes do prazo, isolamento entre UIDs, conflito da segunda cápsula na mesma edição e exclusão.
- [x] Validar abrir após prazo em teste controlado e comportamento sem chave.
- [x] Conferir logs sem expor conteúdo, tokens, ciphertext ou segredos.

### P1 — Segurança e confiabilidade
- [x] Validar revogação por exclusão de conta com Firebase Admin/ADC em staging.
- [x] Validar desativação sem exclusão com credencial administrativa adequada.
- [x] Confirmar rate limiting para cápsulas com 60 respostas 200 e a 61ª resposta 429.
- [x] Confirmar auditoria de sucesso para selar e excluir cápsulas.
- [ ] Confirmar auditoria de tentativas negadas e abertura bem-sucedida.
- [ ] Completar autorização por recurso e MFA administrativo antes de qualquer área administrativa.
- [x] Separar roles de migração/runtime e testar grants após V4.
- [ ] Configurar/confirmar backups, restauração, observabilidade e rollback.
- [x] Confirmar CORS, HTTPS e CSP no staging.
- [ ] Revisar limites de requisição e falha fechada.

### Fase atual e ponto de parada
- **Fase atual:** P1 — segurança e confiabilidade.
- **Última etapa concluída:** teste controlado de desativação Firebase no staging, com login HTTP 200, desativação aprovada, token antigo HTTP 401 e cleanup concluído.
- **Próxima etapa:** confirmar auditoria de tentativas negadas e abertura bem-sucedida das cápsulas.
- **Não foi feito nesta fase:** alterar código da aplicação, alterar variáveis do Railway, testar produção ou modificar usuários reais.
- **Bloqueio atual:** nenhuma etapa de revogação está bloqueada; a próxima prioridade é a auditoria específica das cápsulas.

### P2 — Notificações persistentes
- [ ] Modelar tabela de notificações por usuário e migração Flyway.
- [ ] Criar endpoints autenticados para listar, marcar como lida e dispensar.
- [ ] Definir deduplicação, retenção, paginação e índices.
- [ ] Integrar o Backstage sem anunciar sucesso antes da resposta da API.
- [ ] Testar isolamento entre contas, concorrência, offline e troca de sessão.

### P3 — Upload seguro de avatar/fotos
- [ ] Escolher serviço de armazenamento privado.
- [ ] Definir formatos permitidos, limites, validação por conteúdo, dimensões e cotas.
- [ ] Remover metadados sensíveis e gerar nomes internos aleatórios.
- [ ] Criar upload autenticado, autorização por proprietário, substituição e exclusão.
- [ ] Testar arquivos falsificados, excesso de tamanho, SVG ativo, EXIF, abuso de cota e URLs expiradas.

### P4 — Experiência e lançamento
- [ ] Finalizar gestos cinematográficos e transições sem prejudicar acessibilidade.
- [ ] Respeitar `prefers-reduced-motion`, teclado, foco e leitores de tela.
- [ ] Validar em Android, iOS, desktop e navegadores reais; o dock móvel foi validado em viewport headless, mas não em dispositivos físicos.
- [ ] Revisar performance, responsividade, estados de erro e conexão lenta.
- [ ] Completar Discover, Radio, Collections e Tools conforme escopo.
- [ ] Revisar privacidade, termos, direitos autorais e LGPD antes de lançamento público.

## 9. Critérios para considerar a cápsula pronta

A cápsula só pode ser marcada como concluída quando todos os pontos forem comprovados:
1. V4 aplicada no banco do ambiente alvo.
2. API implantada com o código atual e chave válida no serviço correto.
3. Backup seguro da chave verificado.
4. Grants da role de runtime revisados.
5. Testes automatizados e smoke tests reais aprovados.
6. Nenhum conteúdo privado aparece em logs, localStorage, cache ou respostas antes do prazo.
7. Isolamento entre usuários e comportamento de conta revogada/inativa confirmados.
8. Plano de recuperação/rollback documentado.

## 10. Orientações para Claude e outros agentes

Antes de começar:
1. Ler este arquivo e `README.md`, `docs/arquitetura.md`, `docs/seguranca.md`, `docs/implantacao.md` e `docs/kanban.md`.
2. Inspecionar a branch e o estado real dos arquivos; não presumir que este documento substitui auditoria do código.
3. Distinguir código local, código enviado ao GitHub, código implantado e configuração externa.
4. Não aplicar migrações, alterar secrets ou fazer deploy sem verificar ambiente, branch, impacto e autorização.
5. Nunca solicitar, imprimir ou commitar o valor de `KIWI_CAPSULA_CHAVE`, JSON de service account, tokens ou senhas.
6. Manter código, comentários e documentação em português, com identificadores sem acentos.
7. Fazer mudanças pequenas, testáveis e documentadas; não reescrever módulos que já funcionam sem necessidade.
8. Ao terminar uma tarefa, atualizar este arquivo, `docs/kanban.md` e os documentos específicos afetados, registrando testes e evidências reais.

### Prompt inicial sugerido para Claude

"Leia `CONTEXTO.md` e os documentos relacionados antes de agir. Faça primeiro uma auditoria somente leitura da branch atual, do código de cápsulas, da migração V4 e da configuração de implantação. Não mostre nem solicite valores de secrets. Compare o código do repositório com o commit ativo no Railway e com o histórico Flyway do staging, se houver acesso autorizado. Não aplique migrações, não altere secrets e não faça deploy nesta primeira etapa. Entregue um relatório separando: confirmado no código, confirmado no ambiente, pendente e divergente. Preserve a arquitetura e a documentação em português."

---

## 11. Histórico resumido de decisões

- A Kiwi deve ser uma marca/ecossistema criativo, não apenas uma loja.
- A experiência inicial deve ser gratuita e priorizar identidade e qualidade.
- Stack definida em Next.js/TypeScript, Java 25/Spring Boot, PostgreSQL/Neon, Firebase Auth, Vercel e Railway.
- O usuário está aprendendo desenvolvimento e prefere código, comentários e documentação em português.
- Organização de trabalho desejada: Kanban, entregas pequenas e critérios de aceitação.
- Não confiar em Supabase como escolha padrão; a arquitetura atual usa PostgreSQL/Neon e backend Java próprio.
- A cápsula do tempo é uma experiência privada, cifrada e com abertura futura controlada pelo servidor.
- Não confundir notificações em sessão com notificações persistentes.
- Não confundir foto de perfil do Google com upload próprio de imagens.
