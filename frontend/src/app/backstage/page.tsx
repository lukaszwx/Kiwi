"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Marca } from "../../componentes/Marca";
type Modo = "entrar"|"cadastro"|"recuperar";
export default function Backstage() {
  const [modo,setModo]=useState<Modo>("entrar");
  const [visivel,setVisivel]=useState(false);
  const [email,setEmail]=useState("");
  const [senha,setSenha]=useState("");
  const [nome,setNome]=useState("");
  const emailInvalido=!!email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  function alterarModo(novo:Modo) { setModo(novo);setSenha("");setVisivel(false); }
  // A integração de identidade é uma entrega separada. Nesta versão jamais enviamos estas informações.
  return <main className="backstage"><aside className="backstage-arte"><Marca/><img src="/artes/backstage.webp" width="1122" height="1402" alt="Personagem abrindo uma porta para um estúdio criativo"/></aside><section className="backstage-form"><Link href="/" className="voltar"><ArrowLeft size={18}/> Início</Link>
    {modo!=="recuperar"&&<div className="abas-autenticacao"><span className={modo==="cadastro"?"seletor cadastro":"seletor"}/><button type="button" aria-pressed={modo==="entrar"} onClick={()=>alterarModo("entrar")}>Entrar</button><button type="button" aria-pressed={modo==="cadastro"} onClick={()=>alterarModo("cadastro")}>Criar conta</button></div>}
    {modo==="recuperar"&&<button className="voltar" onClick={()=>alterarModo("entrar")}><ArrowLeft size={18}/> Voltar ao login</button>}
    <div className="formulario-conteudo" key={modo}><h1>{modo==="cadastro"?"Faça parte da Kiwi.":modo==="recuperar"?"Recuperar senha.":"Entre na Kiwi."}</h1>
      {modo==="cadastro"&&<label>Nome<input autoComplete="name" value={nome} onChange={e=>setNome(e.target.value)} placeholder="Seu nome"/></label>}
      <label>E-mail<input type="email" aria-invalid={emailInvalido} aria-describedby={emailInvalido?"erro-email":undefined} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Seu e-mail"/>{emailInvalido&&<small id="erro-email" className="erro" role="alert">Informe um e-mail válido.</small>}</label>
      {modo!=="recuperar"&&<label>Senha<div className="campo-senha"><input type={visivel?"text":"password"} autoComplete={modo==="cadastro"?"new-password":"current-password"} value={senha} onChange={e=>setSenha(e.target.value)} placeholder="Sua senha"/><button aria-label={visivel?"Ocultar senha":"Mostrar senha"} type="button" onClick={()=>setVisivel(!visivel)}>{visivel?<EyeOff size={21}/>:<Eye size={21}/>}</button></div></label>}
      {modo==="entrar"&&<button type="button" className="link-botao" onClick={()=>alterarModo("recuperar")}>Esqueceu sua senha?</button>}
      <button className="botao" disabled aria-describedby="motivo-auth">{modo==="cadastro"?"Criar conta":modo==="recuperar"?"Enviar instruções":"Entrar"}</button>
      <p id="motivo-auth" className="aviso">Prévia v0.1: a autenticação real estará disponível após a configuração do Firebase. Nenhum dado é enviado.</p>
      {modo==="cadastro"&&<p className="texto-legal">Leia os <Link href="/termos">termos</Link> e a <Link href="/privacidade">privacidade</Link>.</p>}
    </div>
  </section></main>;
}
