import Link from "next/link";
import { Marca } from "../componentes/Marca";
export default function NaoEncontrada() { return <main className="pagina-404"><Marca/><section><h1>Sem sinal.</h1><p>Essa página não está disponível.</p><Link className="botao principal" href="/">Voltar à Kiwi</Link></section></main>; }
