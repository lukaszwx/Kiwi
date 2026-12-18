import type { Metadata } from "next";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/700.css";
import "./globais.css";
import { NavegacaoMovel } from "../componentes/NavegacaoMovel";

export const metadata: Metadata = {
  title: { default: "Kiwi — Cultura em movimento", template: "%s · Kiwi" },
  description: "Descubra música, arte, design e ferramentas criativas.",
  icons: { icon: "/simbolo.svg" }
};
export default function Estrutura({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.tema=localStorage.getItem('kiwi:tema:v1')==='escuro'?'escuro':'claro'}catch(e){}"}}/></head><body>{children}<NavegacaoMovel/></body></html>;
}
