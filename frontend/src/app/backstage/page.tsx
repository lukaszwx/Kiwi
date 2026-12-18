"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { createUserWithEmailAndPassword, GoogleAuthProvider, onIdTokenChanged, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, type User } from "firebase/auth";
import { Marca } from "../../componentes/Marca";
import { PainelBackstage, type PerfilBackstage } from "../../componentes/PainelBackstage";
import { firebaseConfigurado, mensagemDeErro, obterAutenticacao } from "../../servicos/firebase";
import { alterarRemoto, listarRemotos } from "../../servicos/favoritos";
import { lerSalvosLocais, substituirSalvos } from "../../servicos/salvos";
import type { Universo } from "../../dados/universos";

type Modo = "entrar" | "cadastro" | "recuperar";


export default function Backstage() {
  const [modo, setModo] = useState<Modo>("entrar");
  const [visivel, setVisivel] = useState(false);
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nome, setNome] = useState("");
  const [aceitou, setAceitou] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [perfil, setPerfil] = useState<PerfilBackstage | null>(null);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [inicializado, setInicializado] = useState(!firebaseConfigurado);
  const [disponivel, setDisponivel] = useState(firebaseConfigurado);
  const [online, setOnline] = useState(true);
  const trava = useRef(false);
  const emailInvalido = !!email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const senhaInvalida = modo === "cadastro" && !!senha && senha.length < 12;
  const nomeInvalido = modo === "cadastro" && !!nome && !nome.trim();

  function atualizarPerfil(usuario: User | null) {
    setPerfil(usuario ? {uid: usuario.uid, displayName: usuario.displayName, email: usuario.email, emailVerified: usuario.emailVerified, provedores: usuario.providerData.map(provedor => provedor.providerId)} : null);
  }

  useEffect(() => {
    function atualizarConexao() { setOnline(navigator.onLine); }
    atualizarConexao();
    window.addEventListener("online", atualizarConexao);
    window.addEventListener("offline", atualizarConexao);
    let cancelar: (() => void) | undefined;
    if (firebaseConfigurado) {
      try {
        cancelar = onIdTokenChanged(obterAutenticacao(), usuario => {
          atualizarPerfil(usuario);
          setInicializado(true);
        }, () => {
          setDisponivel(false);
          setInicializado(true);
        });
      } catch {
        setDisponivel(false);
        setInicializado(true);
      }
    }
    return () => {
      cancelar?.();
      window.removeEventListener("online", atualizarConexao);
      window.removeEventListener("offline", atualizarConexao);
    };
  }, []);

  useEffect(() => {
    if (sucesso !== "Você entrou na Kiwi.") return;
    const temporizador = window.setTimeout(() => setSucesso(atual => atual === "Você entrou na Kiwi." ? "" : atual), 2500);
    return () => window.clearTimeout(temporizador);
  }, [sucesso]);

  useEffect(() => {
    if (!perfil || !online) return;
    let ativo = true;
    void (async () => {
      try {
        const usuario = obterAutenticacao().currentUser;
        if (!usuario || usuario.uid !== perfil.uid) return;
        const token = await usuario.getIdToken();
        const remotos = await listarRemotos(token);
        if (!ativo) return;
        const locais = lerSalvosLocais();
        const unidos = [...new Set([...locais, ...remotos])];
        substituirSalvos(unidos);
        await Promise.all(locais.filter(id => !remotos.includes(id)).map(id =>
          alterarRemoto(token, id, true)));
      } catch {
        // Sem API configurada ou indisponível: o armazenamento local continua funcionando.
      }
    })();
    return () => { ativo = false; };
  }, [perfil?.uid, online]);

  function alterarModo(novo: Modo) {
    if (trava.current) return;
    setModo(novo); setSenha(""); setVisivel(false); setErro(""); setSucesso(""); setAceitou(false);
  }

  const motivo = !disponivel ? "O acesso ainda não foi configurado neste ambiente."
    : !online ? "Você está sem internet."
    : !inicializado ? "Verificando a sessão."
    : !email.trim() || emailInvalido ? "Informe seu e-mail."
    : modo !== "recuperar" && !senha ? "Informe sua senha."
    : modo === "cadastro" && (!nome.trim() || senhaInvalida || !aceitou) ? "Preencha o nome, use 12 caracteres ou mais na senha e confirme a leitura dos termos."
    : "";

  // Bloqueio síncrono: dois toques ou Enter repetido não disparam a mesma ação duas vezes.
  async function executar(acao: () => Promise<void>, permiteOffline = false) {
    if (trava.current || !disponivel || !inicializado) return;
    if (!permiteOffline && !navigator.onLine) { setErro("Você está sem internet."); return; }
    trava.current = true; setOcupado(true); setErro(""); setSucesso("");
    try { await acao(); }
    catch (falha) { setErro(mensagemDeErro(falha)); }
    finally { trava.current = false; setOcupado(false); }
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (motivo) return;
    await executar(async () => {
      const autenticacao = obterAutenticacao();
      if (modo === "recuperar") {
        try { await sendPasswordResetEmail(autenticacao, email.trim()); }
        catch (falha) {
          if ((falha as {code?: string}).code !== "auth/user-not-found") throw falha;
        }
        setSucesso("Se houver uma conta, você receberá instruções por e-mail.");
        return;
      }
      if (modo === "cadastro") {
        const credencial = await createUserWithEmailAndPassword(autenticacao, email.trim(), senha);
        setSenha("");
        // Se o cadastro já foi criado, nunca informe que falhou inteiramente.
        let pendencias = "";
        try { await updateProfile(credencial.user, {displayName: nome.trim()}); }
        catch { pendencias = "Não foi possível salvar o nome agora. "; }
        try {
          await sendEmailVerification(credencial.user);
          setSucesso(pendencias + "Conta criada. Confira sua caixa de entrada.");
        } catch {
          setErro(pendencias + "Conta criada, mas não conseguimos enviar a confirmação. Você pode reenviar.");
        }
        atualizarPerfil(credencial.user);
      } else {
        const credencial = await signInWithEmailAndPassword(autenticacao, email.trim(), senha);
        setSenha("");
        atualizarPerfil(credencial.user);
        setSucesso("Você entrou na Kiwi.");
      }
    });
  }

  async function entrarComGoogle() {
    await executar(async () => {
      const credencial = await signInWithPopup(obterAutenticacao(), new GoogleAuthProvider());
      setSenha("");
      atualizarPerfil(credencial.user);
      setSucesso("Você entrou na Kiwi.");
    });
  }

  async function reenviarConfirmacao() {
    await executar(async () => {
      const usuario = obterAutenticacao().currentUser;
      if (!usuario || usuario.emailVerified) return;
      await sendEmailVerification(usuario);
      setSucesso("Enviamos um novo e-mail de confirmação.");
    });
  }

  async function conferirConfirmacao() {
    await executar(async () => {
      const usuario = obterAutenticacao().currentUser;
      if (!usuario) return;
      await usuario.reload();
      await usuario.getIdToken(true);
      atualizarPerfil(usuario);
      if (usuario.emailVerified) setSucesso("E-mail confirmado.");
      else setErro("Ainda não encontramos a confirmação. Confira sua caixa de entrada.");
    });
  }

  async function sair() {
    await executar(async () => {
      await signOut(obterAutenticacao());
      setPerfil(null); setSenha(""); setEmail(""); setNome(""); setModo("entrar"); setAceitou(false);
      setSucesso("Você saiu da sua conta.");
    }, true);
  }

  async function salvarNome(novoNome: string) {
    const nomeLimpo = novoNome.trim();
    if (!nomeLimpo || nomeLimpo.length > 80 || !perfil || nomeLimpo === perfil.displayName) return;
    await executar(async () => {
      const usuario = obterAutenticacao().currentUser;
      if (!usuario || usuario.uid !== perfil.uid) throw new Error("Sessão alterada");
      await updateProfile(usuario, {displayName: nomeLimpo});
      atualizarPerfil(usuario);
      setSucesso("Perfil atualizado.");
    });
  }

  async function recuperarSenhaDaConta() {
    if (!perfil || !perfil.provedores.includes("password")) return;
    await executar(async () => {
      const autenticacao = obterAutenticacao();
      const usuario = autenticacao.currentUser;
      if (!usuario?.email || usuario.uid !== perfil.uid) throw new Error("Sessão alterada");
      await sendPasswordResetEmail(autenticacao, usuario.email);
      setSucesso("Enviamos as instruções de redefinição ao seu e-mail.");
    });
  }

  async function alternarFavoritoRemoto(universo: Universo, salvou: boolean) {
    if (!perfil) return;
    try {
      const usuario = obterAutenticacao().currentUser;
      if (!usuario || usuario.uid !== perfil.uid) throw new Error("Sessão alterada");
      const token = await usuario.getIdToken();
      await alterarRemoto(token, universo.id, salvou);
    } catch {
      setErro("O item ficou salvo neste navegador, mas não foi possível sincronizá-lo agora.");
    }
  }

  const feedback = <>
    {erro && <p role="alert" className="aviso erro">{erro}</p>}
    {sucesso && <p role="status" className="aviso sucesso-auth"><Check size={19} aria-hidden="true"/>{sucesso}</p>}
  </>;

  if (perfil) return <PainelBackstage key={perfil.uid} perfil={perfil} ocupado={ocupado} online={online}
    feedback={feedback} aoSalvarNome={salvarNome} aoReenviar={reenviarConfirmacao}
    aoConferir={conferirConfirmacao} aoRecuperarSenha={recuperarSenhaDaConta} aoSair={sair}
    aoAlternarFavorito={alternarFavoritoRemoto}/>;

  return <main className="backstage">
    <aside className="backstage-arte"><Marca/><img src="/artes/backstage.webp" width="1122" height="1402" alt="Personagem abrindo uma porta para um estúdio criativo"/></aside>
    <section className="backstage-form">
      <Link href="/" className="voltar"><ArrowLeft size={18}/> Início</Link>
        {modo !== "recuperar" && <div className="abas-autenticacao"><span className={modo === "cadastro" ? "seletor cadastro" : "seletor"}/><button type="button" disabled={ocupado} aria-pressed={modo === "entrar"} onClick={() => alterarModo("entrar")}>Entrar</button><button type="button" disabled={ocupado} aria-pressed={modo === "cadastro"} onClick={() => alterarModo("cadastro")}>Criar conta</button></div>}
        {modo === "recuperar" && <button type="button" disabled={ocupado} className="voltar" onClick={() => alterarModo("entrar")}><ArrowLeft size={18}/> Voltar ao login</button>}
        <form className="formulario-conteudo" key={modo} onSubmit={enviar} aria-busy={ocupado} noValidate>
          <h1>{modo === "cadastro" ? "Faça parte da Kiwi." : modo === "recuperar" ? "Recuperar senha." : "Entre na Kiwi."}</h1>
          {modo === "cadastro" && <label htmlFor="nome-auth">Nome<input id="nome-auth" required disabled={ocupado} maxLength={80} autoComplete="name" value={nome} aria-invalid={nomeInvalido} onChange={e => setNome(e.target.value)} placeholder="Seu nome"/></label>}
          <label htmlFor="email-auth">E-mail<input id="email-auth" type="email" required disabled={ocupado} aria-invalid={emailInvalido} aria-describedby={emailInvalido ? "erro-email" : undefined} autoComplete="email" maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="Seu e-mail"/>{emailInvalido && <small id="erro-email" className="erro" role="alert">Informe um e-mail válido.</small>}</label>
          {modo !== "recuperar" && <label htmlFor="senha-auth">Senha<div className="campo-senha"><input id="senha-auth" required disabled={ocupado} type={visivel ? "text" : "password"} aria-invalid={senhaInvalida} aria-describedby={senhaInvalida ? "erro-senha" : undefined} autoComplete={modo === "cadastro" ? "new-password" : "current-password"} value={senha} onChange={e => setSenha(e.target.value)} placeholder="Sua senha"/><button aria-label={visivel ? "Ocultar senha" : "Mostrar senha"} aria-pressed={visivel} type="button" onClick={() => setVisivel(!visivel)}>{visivel ? <EyeOff size={21}/> : <Eye size={21}/>}</button></div>{senhaInvalida && <small id="erro-senha" className="erro" role="alert">Use pelo menos 12 caracteres.</small>}</label>}
          {modo === "entrar" && <button type="button" disabled={ocupado} className="link-botao" onClick={() => alterarModo("recuperar")}>Esqueceu sua senha?</button>}
          {modo === "cadastro" && <label className="aceite-auth"><input type="checkbox" checked={aceitou} disabled={ocupado} onChange={e => setAceitou(e.target.checked)}/><span className="texto-legal">Li os <Link href="/termos" target="_blank">termos</Link> e a <Link href="/privacidade" target="_blank">política de privacidade</Link>.</span></label>}
          <button className="botao" type="submit" disabled={ocupado || !!motivo} aria-describedby={motivo ? "motivo-auth" : undefined}>
            {ocupado ? <><LoaderCircle size={20} className="girar-auth"/> Aguarde...</> : modo === "cadastro" ? "Criar conta" : modo === "recuperar" ? "Enviar instruções" : "Entrar"}
          </button>
          {motivo && <p id="motivo-auth" className="texto-legal">{motivo}</p>}
          {feedback}
          {modo !== "recuperar" && <><div className="separador-auth"><span>ou</span></div><button type="button" className="botao secundario-auth" disabled={ocupado || !disponivel || !inicializado || !online || (modo === "cadastro" && !aceitou)} onClick={entrarComGoogle}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3.1v2.6h3.3c1.9-1.7 2.9-4.4 2.9-7.6zM12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.6a6 6 0 0 1-9-3.3H3v2.7A10 10 0 0 0 12 22zM6.4 13.7a6 6 0 0 1 0-3.4V7.6H3a10 10 0 0 0 0 8.8l3.4-2.7zM12 6a5.4 5.4 0 0 1 3.8 1.5l2.9-2.9A9.6 9.6 0 0 0 12 2a10 10 0 0 0-9 5.6l3.4 2.7A6 6 0 0 1 12 6z"/></svg> Continuar com Google</button>{modo === "entrar" && <p className="texto-legal">Se for seu primeiro acesso com Google, leia os <Link href="/termos" target="_blank">termos</Link> e a <Link href="/privacidade" target="_blank">privacidade</Link> antes de continuar.</p>}</>}
        </form>
    </section>
  </main>;
}
