import {obterAutenticacao} from "./firebase";

export type ResumoCapsula = {id:string; edicao:number; criadaEm:string; aberturaEm:string; disponivel:boolean};
export type ConteudoCapsula = {musicas:string[]; mensagem:string; memoria:string; expectativa:string};
export type CapsulaAberta = {resumo:ResumoCapsula; conteudo:ConteudoCapsula};
const base = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, "");

async function solicitar<T>(uid:string, caminho = "", metodo = "GET", conteudo?:ConteudoCapsula, signal?:AbortSignal):Promise<T> {
  if (!base) throw new Error("A cápsula ainda não está disponível neste ambiente.");
  if (!navigator.onLine) throw new Error("Sem conexão. Tente novamente quando estiver online.");
  const usuario = obterAutenticacao().currentUser;
  if (!usuario || usuario.uid !== uid) throw new Error("Sua sessão mudou.");
  const token = await usuario.getIdToken();
  if (obterAutenticacao().currentUser?.uid !== uid) throw new Error("Sua sessão mudou.");
  const resposta = await fetch(base+"/api/v1/capsulas"+caminho,{method:metodo,signal,cache:"no-store",headers:{Authorization:"Bearer "+token,...(conteudo?{"Content-Type":"application/json"}:{})},body:conteudo?JSON.stringify(conteudo):undefined});
  if (obterAutenticacao().currentUser?.uid !== uid) throw new Error("Sua sessão mudou.");
  if (!resposta.ok) throw new Error(resposta.status===423 ? "Ainda não é hora de abrir esta cápsula." : resposta.status===409 ? "Você já selou uma cápsula nesta edição." : resposta.status===429 ? "Muitas solicitações. Aguarde um pouco." : "Não foi possível confirmar a operação da cápsula.");
  const corpo = await resposta.json();
  if (!corpo.sucesso || corpo.dados == null) throw new Error("Resposta indisponível.");
  return corpo.dados as T;
}
export const listarCapsulas = (uid:string, signal?:AbortSignal) => solicitar<ResumoCapsula[]>(uid,"","GET",undefined,signal);
export const selarCapsula = (uid:string, conteudo:ConteudoCapsula) => solicitar<ResumoCapsula>(uid,"","POST",conteudo);
export const abrirCapsula = (uid:string, id:string) => solicitar<CapsulaAberta>(uid,"/"+encodeURIComponent(id));
export const excluirCapsula = (uid:string, id:string) => solicitar(uid,"/"+encodeURIComponent(id),"DELETE");
