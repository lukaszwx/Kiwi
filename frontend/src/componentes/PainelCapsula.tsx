"use client";
import {useRef,useState} from "react";
import {IconeKiwi} from "./IconeKiwi";
import {abrirCapsula, excluirCapsula, selarCapsula, type ResumoCapsula, type ConteudoCapsula, type CapsulaAberta} from "../servicos/capsulas";

const vazio = ():ConteudoCapsula => ({musicas:["","",""],mensagem:"",memoria:"",expectativa:""});
export function dataCapsula(data:string) {return new Date(data).toLocaleDateString("pt-BR",{dateStyle:"long"});}
export function PainelCapsula({uid, online, itens, carregando, erro, atualizar, alterou}:{uid:string;online:boolean;itens:ResumoCapsula[]|null;carregando:boolean;erro:string;atualizar:()=>void;alterou:()=>void}) {
  const [conteudo,definirConteudo] = useState(vazio);
  const [etapa,definirEtapa] = useState(0);
  const [confirmou,definirConfirmou] = useState(false);
  const [ocupado,definirOcupado] = useState(false);
  const [falha,definirFalha] = useState("");
  const [sucesso,definirSucesso] = useState("");
  const [aberta,definirAberta] = useState<CapsulaAberta|null>(null);
  const [excluir,definirExcluir] = useState<string|null>(null);
  const trava = useRef(false);
  const valida = [conteudo.musicas.every(m=>m.trim()),!!conteudo.memoria.trim()&&!!conteudo.mensagem.trim()&&!!conteudo.expectativa.trim(),confirmou][etapa-1];
  const edicao = new Date().getUTCFullYear();
  const selo = itens?.find(i=>i.edicao===edicao);
  async function executar(acao:()=>Promise<void>){
    if(trava.current || !online) return;
    trava.current=true;definirOcupado(true);definirFalha("");definirSucesso("");
    try {await acao();}catch(e){definirFalha(e instanceof Error?e.message:"Operação indisponível.");}
    finally {trava.current=false;definirOcupado(false);}
  }
  return <section className="capsula-painel" aria-label="Cápsula do tempo">
    <div className="capsula-capa"><div><h1>Cápsula do tempo<span>.</span></h1><p>Três músicas. Uma memória. Uma mensagem para quem você vai ser.</p>{!selo && etapa===0 && <button className="botao" disabled={!online||!itens||carregando} onClick={()=>definirEtapa(1)}>Criar minha cápsula <IconeKiwi tipo="capsula" width="23"/></button>}</div><div className="capsula-escultura" aria-hidden="true"><div className="capsula-vidro"><i/><i/><i/></div></div></div>
    {carregando&&<p role="status" className="sala-notificacao">Consultando suas cápsulas…</p>}
    {erro&&<p role="alert" className="sala-notificacao erro">{erro} <button className="link-botao" onClick={atualizar} disabled={carregando||!online}>Tentar novamente</button></p>}
    {falha&&<p role="alert" className="sala-notificacao erro">{falha}</p>}
    {sucesso&&<p role="status" className="sala-notificacao"><IconeKiwi tipo="confirmar" width="22"/>{sucesso}</p>}
    {etapa>0&&!selo&&<form className="sala-config-card capsula-form" onSubmit={e=>{e.preventDefault();if(!valida)return;if(etapa<3){definirEtapa(etapa+1);return;}void executar(async()=>{await selarCapsula(uid,conteudo);definirConteudo(vazio());definirConfirmou(false);definirEtapa(0);definirSucesso("Sua cápsula foi selada.");alterou();});}}>
      <progress value={etapa} max={3} aria-label="Etapa da cápsula"/>
      {etapa===1&&<><h2>O som deste momento.</h2>{conteudo.musicas.map((m,i)=><label key={i}>Música {i+1}<input maxLength={160} required value={m} onChange={e=>definirConteudo(antigo=>({...antigo,musicas:antigo.musicas.map((v,j)=>i===j?e.target.value:v)}))} placeholder="Artista e título"/></label>)}</>}
      {etapa===2&&<><h2>O que você quer guardar?</h2>{([["memoria","Uma memória"],["mensagem","Uma mensagem para você"],["expectativa","O que espera daqui a um ano"]] as const).map(([chave,rotulo])=><label key={chave}>{rotulo}<textarea required maxLength={1200} rows={3} value={conteudo[chave]} onChange={e=>definirConteudo(antigo=>({...antigo,[chave]:e.target.value}))}/></label>)}</>}
      {etapa===3&&<><h2>Até daqui a um ano.</h2><p>Você não poderá editar nem acessar o conteúdo por 365 dias. Pode excluir a cápsula antes da abertura, mas isso apaga a memória permanentemente.</p><label className="aceite-auth"><input type="checkbox" checked={confirmou} onChange={e=>definirConfirmou(e.target.checked)}/> Entendi e quero selar minha cápsula.</label></>}
      <div className="capsula-acoes"><button type="button" className="link-botao" disabled={ocupado} onClick={()=>definirEtapa(etapa-1)}>Voltar</button><button type="submit" className={"botao"+(ocupado?" botao-progresso":"")} disabled={ocupado||!online||!valida||!itens}>{ocupado?"Selando…":etapa===3?"Selar cápsula":"Continuar"}</button></div>
    </form>}
    {itens&&<div className="capsula-historico"><h2>Suas cápsulas</h2>{!itens.length&&<p>Nenhuma cápsula selada.</p>}{itens.map(i=><article className="capsula-registro" key={i.id}><IconeKiwi tipo="capsula" width="40"/><div><h3>Edição {i.edicao}</h3><p>{i.disponivel?"Pronta para abrir":"Abre em "+dataCapsula(i.aberturaEm)}</p></div><button className="botao" disabled={!i.disponivel||!online||ocupado} onClick={()=>void executar(async()=>definirAberta(await abrirCapsula(uid,i.id)))}>{i.disponivel?"Abrir":"Selada"}</button><button className="link-botao" disabled={ocupado||!online} onClick={()=>definirExcluir(i.id)}>Excluir</button>{excluir===i.id&&<div className="capsula-confirmacao"><p>Excluir definitivamente esta cápsula?</p><button className="link-botao" disabled={ocupado} onClick={()=>definirExcluir(null)}>Cancelar</button><button className="botao sair-sala" disabled={ocupado||!online} onClick={()=>void executar(async()=>{await excluirCapsula(uid,i.id);if(aberta?.resumo.id===i.id)definirAberta(null);definirExcluir(null);definirSucesso("Cápsula excluída.");alterou();})}>Confirmar exclusão</button></div>}</article>)}</div>}
    {aberta&&<article className="sala-config-card capsula-aberta"><div className="dock-painel-topo"><h2>De você, para você.</h2><button className="botao-icone" aria-label="Fechar cápsula" onClick={()=>definirAberta(null)}><IconeKiwi tipo="fechar" width="24"/></button></div><p>Selada em {dataCapsula(aberta.resumo.criadaEm)}</p><h3>Suas músicas</h3><ol>{aberta.conteudo.musicas.map((m,i)=><li key={i}>{m}</li>)}</ol><h3>Memória</h3><p>{aberta.conteudo.memoria}</p><h3>Mensagem</h3><p>{aberta.conteudo.mensagem}</p><h3>Expectativa</h3><p>{aberta.conteudo.expectativa}</p></article>}
  </section>;
}
