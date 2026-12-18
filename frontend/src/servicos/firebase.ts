import { getApp, getApps, initializeApp } from "firebase/app";
import { browserSessionPersistence, browserPopupRedirectResolver, getAuth, initializeAuth } from "firebase/auth";

// A configuração Web identifica o projeto e é pública. Nunca coloque uma
// chave privada de conta de serviço em variáveis NEXT_PUBLIC ou no navegador.
const configuracao = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseConfigurado = !!(configuracao.apiKey && configuracao.authDomain && configuracao.projectId && configuracao.appId);

export function obterAutenticacao() {
  if (!firebaseConfigurado) throw new Error("Firebase não configurado.");
  // Mantém a sessão na aba atual, em vez de persistir indefinidamente em um dispositivo compartilhado.
  const aplicativo = getApps().some(app => app.name === "[DEFAULT]") ? getApp() : initializeApp(configuracao);
  try {
    const autenticacao = initializeAuth(aplicativo, {
      persistence: browserSessionPersistence,
      popupRedirectResolver: browserPopupRedirectResolver,
    });
    autenticacao.languageCode = "pt-BR";
    return autenticacao;
  } catch (erro) {
    if ((erro as {code?: string}).code !== "auth/already-initialized") throw erro;
    return getAuth(aplicativo);
  }
}

export function mensagemDeErro(erro: unknown): string {
  // Não exponha o conteúdo de erros do SDK, nem confirme contas existentes.
  const codigo = (erro as {code?: string} | null)?.code;
  switch (codigo) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
    case "auth/user-disabled": return "Não foi possível entrar. Confira seus dados ou recupere a senha.";
    case "auth/email-already-in-use": return "Não foi possível criar a conta. Tente entrar ou recuperar sua senha.";
    case "auth/invalid-email": return "Informe um e-mail válido.";
    case "auth/weak-password":
    case "auth/password-does-not-meet-requirements": return "A senha não atende aos requisitos de segurança.";
    case "auth/network-request-failed": return "Sem conexão com o serviço. Verifique sua internet e tente novamente.";
    case "auth/too-many-requests": return "Muitas tentativas. Aguarde um pouco antes de tentar novamente.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request": return "O acesso com Google foi cancelado.";
    case "auth/popup-blocked": return "O navegador bloqueou a janela do Google. Permita a janela ou entre com e-mail.";
    case "auth/unauthorized-domain":
    case "auth/operation-not-allowed":
    case "auth/configuration-not-found": return "Este método de acesso ainda não foi habilitado para a Kiwi.";
    default: return "Não conseguimos concluir a ação. Tente novamente.";
  }
}
