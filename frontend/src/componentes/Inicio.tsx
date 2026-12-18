"use client";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowUpRight, Menu, X, Search, Check, Copy, Download, CirclePlay } from "lucide-react";
import Link from "next/link";
import { Marca } from "./Marca";
import { IconeKiwi, type TipoIcone } from "./IconeKiwi";

const universos: {id: string; nome: string; descricao: string; imagem: string; tipo: TipoIcone; cor: string}[] = [
  {id:"discover",nome:"Discover",descricao:"Arte, cidade e cultura independente.",imagem:"discover",tipo:"discover",cor:"papel"},
  {id:"radio",nome:"Radio",descricao:"Do boombap ao soul. Novas frequências.",imagem:"radio",tipo:"radio",cor:"verde"},
  {id:"tools",nome:"Tools",descricao:"Ferramentas para fazer ideias saírem do papel.",imagem:"tools",tipo:"tools",cor:"escuro"},
  {id:"collections",nome:"Collections",descricao:"Uma coleção de arte para levar com você.",imagem:"collections",tipo:"collections",cor:"papel"}
];

export default function Inicio() {
  const raiz = useRef<HTMLElement>(null);
  const [menu,setMenu] = useState(false);
  const [buscaAberta,setBuscaAberta] = useState(false);
  const [busca,setBusca] = useState("");
  const [copiado,setCopiado] = useState(false);
  const resultados = universos.filter(u => (u.nome+" "+u.descricao).toLowerCase().includes(busca.toLowerCase()));
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => { if (temporizador.current) clearTimeout(temporizador.current); }, []);
  useEffect(() => {
    // A animação é melhoria progressiva: nunca esconde o site durante o carregamento.
    gsap.registerPlugin(ScrollTrigger);
    const contexto = gsap.context(() => {
      const consultas = gsap.matchMedia();
      consultas.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(".arte-abertura", {clipPath:"inset(0 0 0 12%)",scale:1.035}, {clipPath:"inset(0 0 0 0%)",scale:1,duration:1.05,ease:"power4.out"});
        gsap.fromTo(".titulo-abertura > span", {y:22,opacity:0.7}, {y:0,opacity:1,stagger:.10,duration:.8,ease:"power3.out"});
        gsap.utils.toArray<HTMLElement>(".arte-secao").forEach(el => {
          gsap.fromTo(el, {scale:1.055}, {scale:1,ease:"none",scrollTrigger:{trigger:el,start:"top bottom",end:"bottom center",scrub:true}});
        });
      });
      return () => consultas.revert();
    }, raiz);
    return () => contexto.revert();
  }, []);
  async function copiarEndereco() {
    try {
      await navigator.clipboard.writeText(location.href);
      setCopiado(true);
      if (temporizador.current) clearTimeout(temporizador.current);
      temporizador.current = setTimeout(() => setCopiado(false),1500);
    } catch { setCopiado(false); }
  }
  return <main ref={raiz}>
    <a className="pular" href="#conteudo">Pular para o conteúdo</a>
    <header className="cabecalho">
      <Marca/>
      <nav aria-label="Navegação principal" className="nav-desktop">{universos.map(u=><a key={u.id} href={`#${u.id}`}>{u.nome}</a>)}</nav>
      <div className="acoes-cabecalho">
        <button className="botao-icone" aria-label="Buscar" aria-expanded={buscaAberta} onClick={()=>{setBuscaAberta(!buscaAberta);setMenu(false);}}><Search size={22}/></button>
        <Link className="entrar" href="/backstage"><IconeKiwi tipo="perfil"/> <span>Entrar</span></Link>
        <button className="botao-icone menu-mobile" aria-label={menu?"Fechar menu":"Abrir menu"} aria-expanded={menu} onClick={()=>{setMenu(!menu);setBuscaAberta(false);}}>{menu?<X/>:<Menu/>}</button>
      </div>
      {menu&&<nav className="menu-aberto" aria-label="Menu">{universos.map(u=><a key={u.id} href={`#${u.id}`} onClick={()=>setMenu(false)}><IconeKiwi tipo={u.tipo}/>{u.nome}</a>)}<a href="#sobre" onClick={()=>setMenu(false)}>Sobre</a></nav>}
      {buscaAberta&&<section className="busca-aberta" aria-label="Busca"><div className="campo-busca"><Search/><input autoFocus value={busca} onChange={e=>setBusca(e.target.value)} placeholder="O que você está procurando?" aria-label="Buscar universos"/><button className="botao-icone" onClick={()=>setBuscaAberta(false)} aria-label="Fechar busca"><X/></button></div><div>{resultados.length ? resultados.map(u=><a key={u.id} href={`#${u.id}`} onClick={()=>setBuscaAberta(false)}>{u.nome}<ArrowUpRight size={18}/></a>):<p>Nenhum resultado encontrado.</p>}</div></section>}
    </header>

    <section className="abertura" id="conteudo">
      <img className="arte-abertura" src="/artes/underground.webp" alt="Ilustração urbana com jovem usando fones de ouvido e discos de vinil" fetchPriority="high" width="1672" height="941"/>
      <div className="conteudo-abertura">
        <p className="rotulo">Cultura independente</p>
        <h1 className="titulo-abertura"><span>Cultura</span><span>em movimento<span className="ponto">.</span></span></h1>
        <p>Um lugar para descobrir, ouvir e criar.</p>
        <a className="botao principal" href="#universos">Explorar Kiwi <ArrowDown size={19}/></a>
      </div>
      <span className="credito-arte">Underground — coleção Kiwi</span>
    </section>

    <nav className="universos" id="universos" aria-label="Universos Kiwi">{universos.map(u=><a key={u.id} href={`#${u.id}`}><IconeKiwi tipo={u.tipo}/><span>{u.nome}</span><ArrowUpRight size={17}/></a>)}</nav>

    {universos.map((u,i)=><section key={u.id} id={u.id} className={`secao-universo ${u.cor} ${i%2?"invertida":""}`}>
      <div className="texto-secao"><IconeKiwi tipo={u.tipo}/><h2>{u.nome}<span className="ponto">.</span></h2><p>{u.descricao}</p>
        {u.id==="collections"?<a className="botao" href="/artes/collections.webp" download="kiwi-cut-and-paste.webp">Baixar arte <Download size={18}/></a>:
         u.id==="tools"?<Link className="botao" href="/tools">Abrir ferramentas <ArrowUpRight size={18}/></Link>:
         u.id==="radio"?<Link className="botao" href="/radio">Explorar curadoria <CirclePlay size={18}/></Link>:
         <Link className="botao" href="/discover">Conhecer Discover <ArrowUpRight size={18}/></Link>}
      </div>
      <div className="quadro-arte"><img className="arte-secao" src={`/artes/${u.imagem}.webp`} alt={u.descricao} width="1672" height="941" loading="lazy"/></div>
    </section>)}

    <section className="sobre" id="sobre"><img src="/artes/about.webp" alt="Artistas colaborando em um mural" loading="lazy" width="1672" height="941"/><div><h2>Feita para<br/>criar.</h2><p>Kiwi é uma marca independente de cultura, arte, design e tecnologia. A criatividade não precisa caber em uma categoria.</p><button className="botao" onClick={copiarEndereco}>{copiado?<Check size={18}/>:<Copy size={18}/>} {copiado?"Copiado":"Compartilhar a Kiwi"}</button><span className="sr-only" role="status">{copiado?"Endereço copiado":""}</span></div></section>
    <footer className="rodape"><Marca/><div><a href="#sobre">Sobre a Kiwi</a><Link href="/backstage">Minha conta</Link><Link href="/privacidade">Privacidade</Link><Link href="/termos">Termos</Link></div><small>Kiwi · Cultura independente</small></footer>
  </main>;
}
