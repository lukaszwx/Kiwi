# ROADMAP de desenvolvimento

## Etapa concluida

**Favoritos autenticados por usuario**

- Estado: concluida em 18/12/2026.
- Criterios atendidos:
  - favoritos persistidos no PostgreSQL;
  - acesso somente com Bearer token Firebase;
  - UID obtido do token, nunca do navegador;
  - IDs de universo validados no backend e no banco;
  - salvos locais publicos preservados e isolados dos favoritos autenticados;
  - backend e frontend documentados.
- Evidencias:
  - 83 testes backend aprovados;
  - verificacao TypeScript aprovada;
  - build de producao Next.js aprovado.

## Proxima etapa recomendada

**Seguranca operacional concluida parcialmente**

Concluidos no codigo:
1. Revogacao/desativacao pode ser verificada pelo Firebase Admin SDK via ADC.
2. Status ATIVO e papel ADMIN passam por autorizacao central no backend.
3. Favoritos aplicam limitacao por UID: 60 consultas e 30 escritas por minuto.
4. Alteracoes e negacoes de favoritos podem ser registradas em auditoria persistente.
5. CORS, CSP, frame, referrer, cache e protecoes de conteudo foram configurados.
6. Perfil `producao` exige banco TLS, origem HTTPS e variaveis obrigatorias.
7. CI inclui build Docker do backend.

Pendente antes da implantacao:
- Configurar credencial administrativa real e habilitar verificacao de revogacao.
- Validar credencial ADC e revogacao/desativacao em staging.
- Provisionar as roles separadas de migracao/runtime conforme [implantacao](docs/implantacao.md); codigo, comando de migracao e script de privilegios preparados.
- Configurar Neon/Railway, secrets, TLS, HTTPS e origem CORS real.
- Fazer smoke test em staging com Neon, HTTPS, CORS, auditoria e backup.
- Build Docker aprovado pelo GitHub Actions em 18/12/2026; repetir na imagem final de implantacao.
- Testar 429, Retry-After, status de conta e negacoes de propriedade.
- Implementar administracao, MFA e auditoria administrativa completa.
- Configurar observabilidade, restauracao testada e rollback.

## Depois da seguranca

- Completar Discover e categorias.
- Completar Radio sem hospedagem nao autorizada.
- Completar Tools.
- Completar Collections.
- Implementar administracao, agendamento e auditoria.
- Executar testes E2E reais, acessibilidade, desempenho, LGPD e revisao juridica.
- Preparar lancamento publico da v1.0.

### Motion & Backstage (v0.2)
- [x] Implementar tema líquido com alternativa acessível, dock móvel e ícones de marca.
- [x] Implementar cápsula anual e criptografia no backend, fluxo privado no frontend e aviso de abertura.
- [ ] Aprovar verificações de CI e revisar experiência em dispositivos reais.
- [ ] Aplicar migração V4, privilégios e chave em ambiente controlado, verificar API real e promover versão.
- [ ] Evoluir notificações persistentes e upload seguro de foto.
