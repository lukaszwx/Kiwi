"use client";
import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Bookmark, Check, ChevronRight, CircleHelp, Home, LoaderCircle, LogOut, Mail, Settings2, ShieldCheck, UserRound, WifiOff, X } from "lucide-react";
import { Marca } from "./Marca";
import { IconeKiwi } from "./IconeKiwi";
import { BotaoSalvar } from "./BotaoSalvar";
import { universos, type IdUniverso, type Universo } from "../dados/universos";
import { definirSalvo, usarSalvos } from "../servicos/salvos";
import { alterarRemoto, apiFavoritosConfigurada, listarRemotos } from "../servicos/favoritos";
import { obterAutenticacao } from "../servicos/firebase";

export type PerfilBackstage = {
  uid: string;
  displayName: string | null;
  email: string | null;
  emailVerified: boolean;
  provedores: string[];
};

type Aba = "inicio" | "salvos" | "conta";

type Propriedades = {
  perfil: PerfilBackstage;
  ocupado: boolean;
  online: boolean;
  feedback: ReactNode;
  aoSalvarNome: (nome: string) => Promise<void>;
  aoReenviar: () => Promise<void>;
  aoConferir: () => Promise<void>;
  aoRecuperarSenha: () => Promise<void>;
  aoSair: () => Promise<void>;
};

function CartaoUniverso({ universo, aoAlterar, aoAlternarFavorito, salvoControlado, bloqueado }: {
  universo: Universo;
  aoAlterar?: (salvou: boolean) => void;
  aoAlternarFavorito?: (universo: Universo, salvou: boolean) => Promise<void>;
  salvoControlado?: boolean;
  bloqueado?: boolean;
}) {
  return <article className="sala-card">
    <Link href={universo.destino} className="sala-card-link">
      <div className="sala-imagem"><img src={`/artes/${universo.imagem}.webp`} alt="" width="1672" height="941" loading="lazy"/></div>
      <div className="sala-card-texto">
        <IconeKiwi tipo={universo.tipo} width="42" height="42"/>
        <div><h3>{universo.nome}</h3><p>{universo.descricao}</p></div>
        <ArrowUpRight size={20} className="sala-seta" aria-hidden="true"/>
      </div>
    </Link>
    <BotaoSalvar universo={universo} aoAlterar={aoAlterar} aoAlternarRemoto={aoAlternarFavorito}
      salvoControlado={salvoControlado} bloqueado={bloqueado}/>
  </article>;
}

export function PainelBackstage({ perfil, ocupado, online, feedback, aoSalvarNome, aoReenviar,
  aoConferir, aoRecuperarSenha, aoSair }: Propriedades) {
  const [aba, setAba] = useState<Aba>("inicio");
  const [nome, setNome] = useState(perfil.displayName ?? "");
  const [salvando, setSalvando] = useState(false);
  const [recuperando, setRecuperando] = useState(false);
  const [alteracao, setAlteracao] = useState<{id:IdUniverso; salvou:boolean} | null>(null);
  const [erroLocal, setErroLocal] = useState("");
  const locais = usarSalvos();
  // Favoritos da conta vivem apenas neste painel, remontado por UID.
  // Sem API configurada, os salvos são estritamente públicos e locais.
  const modoRemoto = apiFavoritosConfigurada;
  const [remotos, setRemotos] = useState<IdUniverso[]>([]);
  const [carregado, setCarregado] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [alterando, setAlterando] = useState(false);
  const [erroRemoto, setErroRemoto] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const travaRemota = useRef(false);
  const salvos = modoRemoto ? remotos : locais;
  const bloqueadoRemoto = modoRemoto && (!online || !carregado || sincronizando || alterando || !!erroRemoto);

  useEffect(() => {
    if (!modoRemoto || !online) return;
    let ativo = true;
    const controlador = new AbortController();
    // Não mostramos dados de outra conta nem importamos salvos públicos automaticamente.
    setSincronizando(true);
    setErroRemoto("");
    void (async () => {
      try {
        const usuario = obterAutenticacao().currentUser;
        if (!usuario || usuario.uid !== perfil.uid) throw new Error("Sessão alterada");
        const token = await usuario.getIdToken();
        if (!ativo || obterAutenticacao().currentUser?.uid !== perfil.uid) return;
        const itens = await listarRemotos(token, controlador.signal);
        if (ativo) { setRemotos(itens); setCarregado(true); }
      } catch {
        if (ativo) setErroRemoto("Não foi possível consultar os salvos da conta.");
      } finally {
        if (ativo) setSincronizando(false);
      }
    })();
    return () => { ativo = false; controlador.abort(); };
  }, [modoRemoto, online, perfil.uid, tentativa]);

  async function gravarRemoto(universo: Universo, salvou: boolean): Promise<boolean> {
    if (bloqueadoRemoto || travaRemota.current) return false;
    travaRemota.current = true;
    setAlterando(true);
    setErroRemoto("");
    try {
      const usuario = obterAutenticacao().currentUser;
      if (!usuario || usuario.uid !== perfil.uid) throw new Error("Sessão alterada");
      const token = await usuario.getIdToken();
      if (obterAutenticacao().currentUser?.uid !== perfil.uid) return false;
      await alterarRemoto(token, universo.id, salvou);
      if (obterAutenticacao().currentUser?.uid !== perfil.uid) return false;
      setRemotos(atuais => salvou ? [...new Set([...atuais, universo.id])] : atuais.filter(id => id !== universo.id));
      return true;
    } catch {
      setErroRemoto("Não foi possível confirmar a alteração. Atualize os salvos antes de tentar novamente.");
      return false;
    } finally {
      travaRemota.current = false;
      setAlterando(false);
    }
  }

  async function alternarFavoritoDaConta(universo: Universo, salvou: boolean) {
    if (await gravarRemoto(universo, salvou)) alterarFavorito(universo.id, salvou);
  }
  const primeiroNome = perfil.displayName?.trim().split(/\s+/)[0]?.slice(0, 28);
  const nomeAtual = perfil.displayName ?? "";
  const nomeValido = nome.trim().length > 0 && nome.trim().length <= 80;
  const nomeAlterado = nome.trim() !== nomeAtual;
  const podeRedefinir = perfil.provedores.includes("password") && !!perfil.email;
  const provedores = [
    ...(perfil.provedores.includes("google.com") ? ["Google"] : []),
    ...(perfil.provedores.includes("password") ? ["E-mail e senha"] : []),
  ].join(" · ") || "Firebase";
  const modulosSalvos = universos.filter(u => salvos.includes(u.id));

  // A tela de login móvel pode estar rolada até o botão de entrada.
  // Reposiciona a sala antes de pintar, sem perder tempo com animação de scroll.
  useLayoutEffect(() => { window.scrollTo({top:0, left:0, behavior:"instant"}); }, [aba]);

  function navegar(nova: Aba) {
    setAba(nova);
    setAlteracao(null);
    setErroLocal("");
    if (nova === "conta") setNome(perfil.displayName ?? "");
  }

  function alterarFavorito(id: IdUniverso, salvou: boolean) {
    setErroLocal("");
    setAlteracao({id, salvou});
  }

  async function desfazer() {
    if (!alteracao) return;
    try {
      if (modoRemoto) {
        const universo = universos.find(item => item.id === alteracao.id);
        if (!universo || !await gravarRemoto(universo, !alteracao.salvou)) return;
      } else definirSalvo(alteracao.id, !alteracao.salvou);
      setAlteracao(null);
      setErroLocal("");
    } catch { setErroLocal("Não foi possível desfazer a alteração."); }
  }

  async function enviarNome(evento: FormEvent) {
    evento.preventDefault();
    if (!nomeValido || !nomeAlterado || ocupado || !online) return;
    setSalvando(true);
    try { await aoSalvarNome(nome.trim()); } finally { setSalvando(false); }
  }

  async function redefinirSenha() {
    if (ocupado || !online) return;
    setRecuperando(true);
    try { await aoRecuperarSenha(); } finally { setRecuperando(false); }
  }

  return <main className="sala">
    <a className="pular" href="#sala-conteudo">Pular para o conteúdo</a>
    <aside className="sala-lateral">
      <div className="sala-marca"><Marca/><span>backstage</span></div>
      <nav className="sala-navegacao" aria-label="Navegação Backstage">
        <button type="button" aria-current={aba === "inicio" ? "page" : undefined} onClick={() => navegar("inicio")}><Home size={20}/><span>Minha sala</span></button>
        <button type="button" aria-current={aba === "salvos" ? "page" : undefined} onClick={() => navegar("salvos")}><Bookmark size={20}/><span>Salvos</span>{salvos.length > 0 && <small>{salvos.length}</small>}</button>
        <button type="button" aria-current={aba === "conta" ? "page" : undefined} onClick={() => navegar("conta")}><Settings2 size={21}/><span>Minha conta</span></button>
      </nav>
      <div className="sala-lateral-base">
        <Link href="/"><ArrowLeft size={18}/> Voltar à Kiwi</Link>
        <button type="button" disabled={ocupado} onClick={aoSair}><LogOut size={18}/> Sair da conta</button>
      </div>
    </aside>

    <section className="sala-conteudo" id="sala-conteudo">
      <header className="sala-topo">
        <Link className="sala-voltar-mobile" href="/" aria-label="Voltar à Kiwi"><ArrowLeft size={22}/></Link>
        <div className="sala-caminho">Backstage <ChevronRight size={15}/> <strong>{aba === "inicio" ? "Minha sala" : aba === "salvos" ? "Salvos" : "Minha conta"}</strong></div>
        <button className="sala-conta-atalho" type="button" onClick={() => navegar("conta")} aria-label="Abrir minha conta">
          <span className="sala-inicial">{primeiroNome ? Array.from(primeiroNome)[0].toUpperCase() : <UserRound size={20}/>}</span>
          <span className="sala-nome">{perfil.displayName || "Minha conta"}</span>
          <ChevronRight size={17}/>
        </button>
      </header>

      {!online && <p className="sala-notificacao" role="status"><WifiOff size={20}/> {modoRemoto ? "Você está offline. Os salvos já carregados continuam visíveis, mas não podem ser alterados." : "Você está offline. Os salvos continuam disponíveis neste navegador."}</p>}
      {feedback}
      {modoRemoto && sincronizando && <p className="sala-notificacao" role="status"><LoaderCircle size={18} className="girar-auth"/> Consultando salvos da conta.</p>}
      {erroRemoto && <div className="sala-notificacao erro" role="alert">{erroRemoto} <button type="button" className="link-botao" disabled={!online || sincronizando || alterando} onClick={() => setTentativa(valor => valor + 1)}>Tentar novamente</button></div>}
      {!perfil.emailVerified && <section className="sala-confirmacao" aria-label="Confirmar e-mail">
        <Mail size={25} aria-hidden="true"/>
        <div><h3>Confirme seu e-mail.</h3><p>Verifique sua caixa de entrada para concluir sua identificação.</p></div>
        <div className="sala-confirmacao-acoes"><button className="botao" disabled={ocupado || !online} onClick={aoConferir}>Já confirmei</button><button className="link-botao" disabled={ocupado || !online} onClick={aoReenviar}>Reenviar e-mail</button></div>
      </section>}

      <div key={aba} className="sala-pagina">
        {aba === "inicio" && <>
          <section className="sala-hero">
            <div className="sala-hero-copy">
              <h1>{primeiroNome ? <>Olá, {primeiroNome}<span>.</span></> : <>Sua sala<span>.</span></>}</h1>
              <p>Descubra, ouça e crie do seu jeito.</p>
              <button className="botao" onClick={() => navegar("salvos")}>Meus salvos <Bookmark size={18}/></button>
            </div>
            <img src="/artes/about.webp" alt="Artistas trabalhando juntos em um ateliê de criação" width="1672" height="941" fetchPriority="high"/>
          </section>
          <section className="sala-explorar" aria-labelledby="sala-explorar-titulo">
            <div className="sala-secao-cabecalho"><h2 id="sala-explorar-titulo">Explore a Kiwi.</h2><Link href="/">Ver início <ArrowUpRight size={16}/></Link></div>
            <div className="sala-grade">{universos.map(u => <CartaoUniverso key={u.id} universo={u} aoAlterar={salvou => alterarFavorito(u.id, salvou)} aoAlternarFavorito={alternarFavoritoDaConta} salvoControlado={modoRemoto ? salvos.includes(u.id) : undefined} bloqueado={bloqueadoRemoto}/>)}</div>
          </section>
        </>}

        {aba === "salvos" && <section className="sala-explorar">
          <div className="sala-titulo-pagina"><h1>Seus salvos<span>.</span></h1><p>{modoRemoto ? "Itens guardados na sua conta Kiwi." : "Itens guardados apenas neste navegador. Não são sincronizados com a sua conta."}</p></div>
          {modoRemoto && !carregado ? <p role="status">Aguardando consulta dos salvos da conta.</p> : modulosSalvos.length ? <div className="sala-grade">{modulosSalvos.map(u => <CartaoUniverso key={u.id} universo={u} aoAlterar={salvou => alterarFavorito(u.id, salvou)} aoAlternarFavorito={alternarFavoritoDaConta} salvoControlado={modoRemoto ? salvos.includes(u.id) : undefined} bloqueado={bloqueadoRemoto}/>)}</div> :
            <div className="sala-vazio">
              <IconeKiwi tipo="collections" width="78" height="78"/>
              <h2>Ainda vazio.</h2><p>Salve seus universos favoritos enquanto explora a Kiwi.</p>
              <button className="botao" onClick={() => navegar("inicio")}>Explorar <ArrowUpRight size={18}/></button>
            </div>}
        </section>}

        {aba === "conta" && <section aria-label="Configurações da conta">
          <div className="sala-titulo-pagina"><h1>Minha conta<span>.</span></h1><p>Gerencie suas informações e o acesso à Kiwi.</p></div>
          <div className="sala-configuracoes">
            <form className="sala-config-card" aria-busy={ocupado} onSubmit={enviarNome}>
              <div className="sala-config-titulo"><UserRound size={23}/><h2>Perfil</h2></div>
              <label htmlFor="nome-perfil">Nome de exibição</label>
              <input id="nome-perfil" value={nome} onChange={e => setNome(e.target.value)} maxLength={80} disabled={ocupado} autoComplete="name"/>
              {!nomeValido && <p className="erro" role="alert">Informe um nome de exibição.</p>}
              <label htmlFor="email-perfil">E-mail</label>
              <input id="email-perfil" value={perfil.email ?? ""} readOnly type="email"/>
              <p className="sala-email-estado">{perfil.emailVerified ? <><Check size={17}/> E-mail confirmado</> : <><Mail size={17}/> Confirmação pendente</>}</p>
              <button className="botao" type="submit" disabled={ocupado || !online || !nomeAlterado || !nomeValido} aria-describedby="motivo-perfil">{salvando ? <><LoaderCircle size={18} className="girar-auth"/> Salvando...</> : "Salvar perfil"}</button>
              <small id="motivo-perfil">{!online ? "Sem internet." : !nomeValido ? "Preencha o nome." : !nomeAlterado ? "Altere o nome para salvar." : ""}</small>
            </form>

            <div className="sala-config-card">
              <div className="sala-config-titulo"><ShieldCheck size={23}/><h2>Segurança</h2></div>
              <dl className="sala-dados"><div><dt>Método de acesso</dt><dd>{provedores}</dd></div><div><dt>Sessão</dt><dd>Este navegador (aba atual)</dd></div></dl>
              {podeRedefinir ? <><button type="button" className="botao secundario-auth" disabled={ocupado || !online} onClick={redefinirSenha}>{recuperando ? <><LoaderCircle size={18} className="girar-auth"/> Enviando...</> : <><Mail size={18}/> Redefinir senha</>}</button><small>Enviaremos um link seguro ao seu e-mail.</small></> :
                <p className="texto-legal">Sua senha é gerenciada pelo provedor de acesso.</p>}
              <button type="button" className="botao sair-sala" disabled={ocupado} onClick={aoSair}><LogOut size={18}/> Sair da conta</button>
            </div>
            <div className="sala-config-card sala-ajuda"><div className="sala-config-titulo"><CircleHelp size={23}/><h2>Privacidade</h2></div><p>A identidade é gerenciada pelo Firebase. Os módulos privados da plataforma e a gestão completa dos dados ainda aguardam a integração do backend.</p><div className="sala-links"><Link href="/privacidade">Política de privacidade <ArrowUpRight size={16}/></Link><Link href="/termos">Termos de uso <ArrowUpRight size={16}/></Link></div></div>
          </div>
        </section>}
      </div>

      {erroLocal && <p className="sala-notificacao erro" role="alert">{erroLocal}</p>}
      {alteracao && <div className="sala-feedback-local" role="status">
        <Check size={19}/><span>{alteracao.salvou ? (modoRemoto ? "Salvo na sua conta." : "Salvo neste navegador.") : "Removido dos salvos."}</span>
        <button onClick={desfazer} disabled={bloqueadoRemoto}>Desfazer</button><button className="sala-feedback-fechar" onClick={() => setAlteracao(null)} aria-label="Fechar aviso"><X size={18}/></button>
      </div>}
    </section>
  </main>;
}
