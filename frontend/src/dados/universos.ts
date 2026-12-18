import type { TipoIcone } from "../componentes/IconeKiwi";

export const universos = [
  {id:"discover", nome:"Discover", descricao:"Arte, cidade e cultura independente.", imagem:"discover", tipo:"discover", cor:"papel", destino:"/discover"},
  {id:"radio", nome:"Radio", descricao:"Do boombap ao soul. Novas frequências.", imagem:"radio", tipo:"radio", cor:"verde", destino:"/radio"},
  {id:"tools", nome:"Tools", descricao:"Ferramentas para fazer ideias saírem do papel.", imagem:"tools", tipo:"tools", cor:"escuro", destino:"/tools"},
  {id:"collections", nome:"Collections", descricao:"Arte para levar com você.", imagem:"collections", tipo:"collections", cor:"papel", destino:"/#collections"},
] as const satisfies readonly {id:string; nome:string; descricao:string; imagem:string; tipo:TipoIcone; cor:string; destino:string}[];

export type Universo = typeof universos[number];
export type IdUniverso = Universo["id"];
