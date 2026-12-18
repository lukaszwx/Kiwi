# Contexto atual da Kiwi

## Estado aprovado

- Fundacao Next.js, Spring Boot, PostgreSQL 17 e Flyway.
- Home responsiva, navegacao, design system preliminar e tres ferramentas locais de cor.
- Backstage com Firebase Auth, Google, e-mail/senha, confirmacao, recuperacao e perfil.
- Verificacao criptografica de ID tokens Firebase no Java.
- API publica de saude implementada.
- API autenticada de identidade implementada.
- Favoritos por usuario sincronizados pelo Java/PostgreSQL.
- Salvos publicos locais separados dos favoritos da conta, sem dados pessoais no localStorage.

## Ultima entrega concluida

Em 18/12/2026 foi concluida a etapa de favoritos autenticados:

1. Criada migracao Flyway V2 com a tabela `favoritos_universos`.
2. Criados `GET`, `PUT` e `DELETE` em `/api/v1/favoritos`.
3. O UID veio exclusivamente do ID token Firebase autenticado.
4. O backend aceitou somente os universos `discover`, `radio`, `tools` e `collections`.
5. O frontend preserva os salvos publicos locais e, quando a API esta configurada, utiliza exclusivamente os favoritos da conta no Backstage.
6. CORS foi limitado pela configuracao `KIWI_FRONTEND_ORIGEM`.
7. Foram atualizados README, arquitetura, seguranca, kanban e testes.

## Estado de seguranca em 18/12/2026

- Backend: 83 testes aprovados, 0 falhas e 0 erros no Maven.
- Frontend: TypeScript aprovado e build de producao Next.js aprovado.
- Playwright: 6 testes aprovados; 6 testes autenticados ficaram bloqueados pela ausencia de configuracao Firebase valida no ambiente.
- PostgreSQL temporario 17 usado sem Docker ou credenciais de producao.
- Verificacao de revogacao Firebase foi preparada via Firebase Admin SDK e ADC; a credencial real ainda precisa ser fornecida ao ambiente.
- Estado ATIVO, papel ADMIN e isolamento por UID foram centralizados no backend.
- Favoritos possuem limite por UID e auditoria persistente.
- Perfil `producao` valida variaveis obrigatorias, PostgreSQL TLS e origem HTTPS.
- CI inclui build Docker do backend; Docker nao estava instalado no ambiente local desta execucao.

## Revisao para manter o endereco original

- Favoritos autenticados nao sao mais mesclados automaticamente aos salvos publicos do navegador. A troca de conta remonta o painel e consulta o servidor; falhas e operacoes offline nao alteram os favoritos remotos.
- Desfazer solicita a operacao inversa ao servidor. Primeiro acesso retorna lista vazia; contas inativas continuam bloqueadas. Testes de isolamento, suspensao e limite 429 foram adicionados ao CI, juntamente com E2E simulados nos modos local e remoto. Resultado: 86 testes Java (0 falhas, 0 erros); 12 testes Playwright aprovados em cada modo (1 ignorado por modo, intencional); TypeScript, Next.js e Docker aprovados. Evidencia: [GitHub Actions](https://github.com/lukaszwx/Kiwi/actions/runs/50365884843).
- A producao frontend permanece no endereco oficial `kiwi-seven-mu.vercel.app`. A API ainda nao esta implantada e nao deve ser habilitada na Vercel ate a validacao operacional.

## Preparacao da implantacao

- Perfil producao exige verificacao de certificado e host do PostgreSQL, verificacao de revogacao Firebase e migracoes executadas separadamente da API. A tarefa `--migrar` reaproveita Flyway com credenciais especificas e nao abre HTTP.
- Verificacao de privilegios e de migracoes no inicio da API, script de concessoes minimas e rota de prontidao PostgreSQL adicionados. Configuracao completa em [implantacao](docs/implantacao.md).
- O CI da preparacao aprovou 92 testes Java sem falhas, TypeScript, Next.js, Playwright local/remoto e Docker. [Resultados](https://github.com/lukaszwx/Kiwi/actions/runs/50368108524).
- A API ainda nao foi conectada ao frontend; provisionamento Railway/Neon, secrets dedicados e validacao real sao pendencias externas.

## Pendencias conhecidas

- Configurar a credencial administrativa real e habilitar verificacao de revogacao/desativacao.
- Validar revogacao e desativacao em staging com Firebase real.
- Provisionar Neon/PostgreSQL com TLS, papel de migracao e papel de runtime separados.
- Configurar a origem HTTPS real e executar smoke test de CORS em staging.
- Executar o build Docker em ambiente com Docker instalado.
- Configurar secrets/ADC no provedor sem armazenar credenciais no Git.
- Testar 429, Retry-After, auditoria e falha fechada em ambiente implantado.
- Implementar autenticacao administrativa, MFA e auditoria administrativa completa.
- Completar autorizacao por recurso e papeis de negocio nos modulos futuros.
- Implementar backups, restauracao, observabilidade e procedimento de rollback.
- Realizar revisao visual e testes reais em dispositivos antes do lancamento.

## Nao atribuir como concluido

- Descoberta completa, radio, administracao, MFA admin, Collections completo e publicacoes nao possuem implementacao completa.
- O backend nao esta implantado.
- Os E2E autenticados simulados nao comprovam a configuracao Firebase real do ambiente.

## v0.2 — Motion & Backstage (branch de desenvolvimento)
- Tema claro/escuro persistido localmente, revelação circular a partir do botão (View Transitions quando suportado; alternativa imediata).
- Dock móvel, ícones Kiwi vetoriais, busca e menu expansíveis; barra de progresso de rolagem.
- Backstage: avatar do Google ou inicial, salvos, conta, cápsulas e notificações internas. As notificações de ações e dispensas vivem na sessão; o desbloqueio vem da API.
- Cápsula: três músicas e três registros escritos, uma por edição UTC, 365 dias de espera definidos pelo PostgreSQL. Conteúdo cifrado com AES-256-GCM, sem cópia local, com UID e UUID autenticados. Desenvolvimento em branch, sem ativação de produção até verificação e migração.
- Antes de atualizar a API: aplicar V4 com usuário de migração e reaplicar os grants do runtime. Configurar KIWI_CAPSULA_CHAVE (32 bytes aleatórios em Base64) exclusivamente no Railway; guardar cópia segura da chave, pois perdê-la torna o conteúdo irrecuperável. Nunca usar a chave de teste fora dos testes.
- Upload de avatar, notificações persistentes/push, gestos adicionais de navegação e revisão visual em dispositivos reais ficam para uma próxima etapa.
