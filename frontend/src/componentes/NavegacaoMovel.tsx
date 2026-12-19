"use client";
import {useEffect, useRef, useState} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {IconeKiwi, type TipoIcone} from "./IconeKiwi";
import {ControleTema} from "./TemaKiwi";
import {usarRolagem} from "./usarRolagem";
import {universos} from "../dados/universos";

export function NavegacaoMovel() {
  const caminho = usePathname();
  const compacto = usarRolagem();
  const [painel, definirPainel] = useState<"menu"|"busca"|null>(null);
  const compactoVisual = compacto && !painel;
  const [termo, definirTermo] = useState("");
  const atraso = useRef<ReturnType<typeof setTimeout>|null>(null);
  const segurou = useRef(false);
  const buscaRef = useRef<HTMLInputElement>(null);
  function cancelarSegurar() { if (atraso.current) clearTimeout(atraso.current); atraso.current = null; }
  useEffect(() => {
    function sair(e: KeyboardEvent) {if(e.key === "Escape") definirPainel(null);}
    window.addEventListener("keydown",sair);
    return () => {window.removeEventListener("keydown",sair); cancelarSegurar();};
  }, []);
  useEffect(() => { definirPainel(null); }, [caminho]);
  useEffect(() => { if (painel === "busca") buscaRef.current?.focus(); }, [painel]);
  if(caminho === "/backstage") return null;
  const itens: {tipo:TipoIcone; nome:string; href:string}[] = [
    {tipo:"home", nome:"Início", href:"/"},
    {tipo:"discover", nome:"Explorar", href:"/#universos"},
    {tipo:"perfil", nome:"Conta", href:"/backstage"}
  ];
  const resultados = universos.filter(u => (u.nome+" "+u.descricao).toLowerCase().includes(termo.toLowerCase()));
  return <>
    <div className="progresso-rolagem" aria-hidden="true"/>
    <div className={"dock-movel"+(compactoVisual ? " compacto" : "")+(painel ? " expandido" : "")}>
      {painel && <section className="dock-painel" aria-label={painel === "menu" ? "Atalhos Kiwi" : "Busca"}>
        {painel === "menu" ? <><div className="dock-painel-topo"><strong>Explore a Kiwi</strong><ControleTema/><button className="botao-icone" aria-label="Fechar menu" onClick={()=>definirPainel(null)}><IconeKiwi tipo="fechar" width="24"/></button></div><nav aria-label="Menu">{universos.map(u=><Link key={u.id} href={"/#"+u.id} onClick={()=>definirPainel(null)}><IconeKiwi tipo={u.tipo}/>{u.nome}</Link>)}<Link href="/#sobre" onClick={()=>definirPainel(null)}>Sobre</Link></nav></>:
        <><div className="campo-busca"><IconeKiwi tipo="buscar" width="26"/><input ref={buscaRef} value={termo} onChange={e=>definirTermo(e.target.value)} aria-label="Buscar universos" placeholder="Buscar na Kiwi"/><button className="botao-icone" aria-label="Fechar busca" onClick={()=>definirPainel(null)}><IconeKiwi tipo="fechar" width="24"/></button></div><div className="dock-resultados">{resultados.length ? resultados.map(u=><Link key={u.id} href={"/#"+u.id} onClick={()=>definirPainel(null)}><IconeKiwi tipo={u.tipo}/>{u.nome}</Link>) : <p>Nenhum resultado encontrado.</p>}</div></>}
      </section>}
      <nav className="dock-botoes" aria-label="Navegação móvel">
        <Link className="dock-explorar" href={itens[1].href} aria-hidden={compactoVisual ? true : undefined} tabIndex={compactoVisual ? -1 : undefined} onClick={()=>definirPainel(null)}><IconeKiwi tipo={itens[1].tipo}/><span>{itens[1].nome}</span></Link>
        <button className="dock-busca" aria-label="Buscar" aria-hidden={compactoVisual ? true : undefined} tabIndex={compactoVisual ? -1 : undefined} aria-expanded={painel==="busca"} onClick={()=>definirPainel(painel==="busca"?null:"busca")}><IconeKiwi tipo="buscar"/><span>Busca</span></button>
        <Link className="dock-inicio" href={itens[0].href} aria-current={caminho==="/"&&!painel?"page":undefined} onClick={()=>definirPainel(null)}><IconeKiwi tipo={itens[0].tipo}/><span>{itens[0].nome}</span></Link>
        <button className="dock-menu" aria-label="Abrir menu" aria-hidden={compactoVisual ? true : undefined} tabIndex={compactoVisual ? -1 : undefined} aria-expanded={painel==="menu"} onPointerDown={()=>{segurou.current=false; atraso.current=setTimeout(()=>{segurou.current=true;definirPainel("menu");},450);}} onPointerUp={cancelarSegurar} onPointerCancel={cancelarSegurar} onPointerLeave={cancelarSegurar} onClick={()=>{if(!segurou.current) definirPainel(painel==="menu"?null:"menu");segurou.current=false;}}><IconeKiwi tipo="menu"/><span>Menu</span></button>
        <Link className="dock-conta" href={itens[2].href} aria-hidden={compactoVisual ? true : undefined} tabIndex={compactoVisual ? -1 : undefined}><IconeKiwi tipo="perfil"/><span>Conta</span></Link>
      </nav>
    </div>
  </>;
}
