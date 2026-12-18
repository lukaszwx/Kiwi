# Requisitos aprovados

## Produto
Marca criativa multidisciplinar. Início gratuito, foco em público e identidade, não em monetização imediata. Português brasileiro. Público interessado em cultura, música, design e arte.

## Escopo do MVP
- Home editorial cinematográfica sem introdução obrigatória; navegação direta.
- Discover: curadoria, publicações, categorias, busca e compartilhamento.
- Radio: curadoria musical e plataformas autorizadas; nunca tocar áudio automaticamente ou hospedar conteúdo sem direitos.
- Tools: paletas, contraste, gradientes, conversão/compressão de imagens, QR Code.
- Collections: arte, wallpapers, downloads com condições de uso claras.
- Backstage: login, cadastro e recuperação em uma única interface. Google, confirmação de e-mail e sessões.
- Admin: gerenciamento de conteúdo, agendamento, métricas e auditoria.
- Perfil e favoritos, com controle de propriedade.
- About, 404, privacidade e termos; versão jurídica definitiva antes do lançamento.

## UX
- Indicador de ação, progresso, sucesso e falha; confirmação só depois da resposta real.
- Segurar para confirmar ações críticas, com opção acessível de confirmação por teclado.
- Validar nos campos, explicar ações indisponíveis, feedback de cópia.
- Avisar falhas de rede; oferecer recuperação e desfazer quando viável.
- Idempotência no backend para operações críticas e pagamentos futuros.
- Microinterações elásticas, menu originado no botão, abas deslizantes, busca expansível, favoritos animados.
- Ícones vetoriais autorais e utilitários; nunca emojis.
- Animação cinematográfica progressiva, sem tela de carregamento artificial; respeito à redução de movimento.
- Meta LCP <= 2,5 s, INP <= 200 ms, CLS <= 0,1; medir em produção e dispositivos reais.

## Limites da v0.1
Home e design system preliminar, navegação e ferramentas locais de cor; telas de identidade e curadoria são prévias explicitamente identificadas. API de saúde e fundação do banco. Nenhuma autenticação, conta ou streaming é simulado como sucesso real.
