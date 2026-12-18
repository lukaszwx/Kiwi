"use client";
import { useEffect, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { PaginaInterna } from "../../componentes/PaginaInterna";
function luminancia(cor:string) {
  const canais=cor.slice(1).match(/.{2}/g)!.map(c=>parseInt(c,16)/255).map(c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4));
  return .2126*canais[0]+.7152*canais[1]+.0722*canais[2];
}
export default function Ferramentas() {
  const [cor1,setCor1]=useState("#8db600"); const [cor2,setCor2]=useState("#191a15");
  const [copiado,setCopiado]=useState("");const [erro,setErro]=useState("");
  const tempo=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>()=>{if(tempo.current)clearTimeout(tempo.current)},[]);
  const contraste=(Math.max(luminancia(cor1),luminancia(cor2))+.05)/(Math.min(luminancia(cor1),luminancia(cor2))+.05);
  const gradiente=`linear-gradient(135deg, ${cor1}, ${cor2})`;
  async function copiar(valor:string,tipo:string) { try {await navigator.clipboard.writeText(valor);setCopiado(tipo);setErro("");if(tempo.current)clearTimeout(tempo.current);tempo.current=setTimeout(()=>setCopiado(""),1500)}catch{setErro("Não foi possível copiar. Selecione e copie o texto manualmente.")} }
  return <PaginaInterna titulo="Tools" descricao="Ferramentas criativas, sem enviar seus dados para o servidor."><img className="imagem-editorial" src="/artes/tools.webp" alt="Mesa de trabalho criativo"/>
    <div className="lista-card"><section className="card"><h2>Paleta de cores</h2><label>Cor principal <input type="color" value={cor1} onChange={e=>setCor1(e.target.value)}/>{cor1}</label><label>Cor secundária <input type="color" value={cor2} onChange={e=>setCor2(e.target.value)}/>{cor2}</label><button className="botao" onClick={()=>copiar(cor1+", "+cor2,"paleta")}>{copiado==="paleta"?<Check/>:<Copy/>}{copiado==="paleta"?"Copiado":"Copiar cores"}</button></section>
    <section className="card"><h2>Contraste</h2><div className="amostra" style={{background:cor1,color:cor2}}>Texto de exemplo</div><p><strong>{contraste.toFixed(2)}:1</strong> · {contraste>=4.5?"Atende AA para texto normal":contraste>=3?"Atende AA para texto grande":"Contraste abaixo do recomendado"}</p></section>
    <section className="card"><h2>Gradiente</h2><div className="amostra" style={{background:gradiente}}/><p style={{overflowWrap:"anywhere"}}>{gradiente}</p><button className="botao" onClick={()=>copiar(gradiente,"gradiente")}>{copiado==="gradiente"?<Check/>:<Copy/>}{copiado==="gradiente"?"Copiado":"Copiar CSS"}</button></section></div>{erro&&<p role="alert">{erro}</p>}<p className="aviso">Conversão de imagens e QR Code serão incorporados em uma próxima versão.</p>
  </PaginaInterna>;
}
