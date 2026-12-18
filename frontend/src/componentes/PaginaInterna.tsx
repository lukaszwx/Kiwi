import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Marca } from "./Marca";
export function PaginaInterna({titulo,descricao,children}: {titulo:string;descricao?:string;children:React.ReactNode}) {
  return <main className="pagina-interna"><Marca/><br/><Link className="voltar" href="/"><ArrowLeft size={18}/> Início</Link><h1>{titulo}<span className="ponto">.</span></h1>{descricao&&<p>{descricao}</p>}{children}</main>;
}
