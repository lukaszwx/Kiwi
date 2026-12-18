import type { SVGProps } from "react";

export type TipoIcone = "home" | "discover" | "radio" | "tools" | "collections" | "perfil" | "buscar" | "favorito" | "menu" | "notificacoes" | "capsula" | "tema-claro" | "tema-escuro" | "fechar" | "voltar" | "confirmar" | "salvos";
// Geometria inspirada nos conceitos vetoriais aprovados, sem emojis.
export function IconeKiwi({ tipo, ...props }: SVGProps<SVGSVGElement> & {tipo: TipoIcone}) {
  return <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" data-icone={tipo} {...props}>
    <g stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      {tipo === "home" && <><path d="M8 29 32 9 56 29V54H39V38H25V54H8Z" fill="var(--verde)"/><path d="M28 23Q32 14 36 23Q32 31 28 23Z" fill="currentColor" stroke="none"/></>}
      {tipo === "discover" && <><circle cx="32" cy="32" r="25" fill="var(--verde)"/><path d="M44 20 38 38 20 44 26 26Z" fill="var(--papel)"/><circle cx="32" cy="32" r="2" fill="currentColor"/></>}
      {tipo === "radio" && <><circle cx="32" cy="32" r="26" fill="var(--verde)"/>{Array.from({length:10},(_,i)=><ellipse key={i} cx="32" cy="14" rx="2" ry="4" fill="currentColor" stroke="none" transform={`rotate(${i*36} 32 32)`}/>)}<circle cx="32" cy="32" r="8" fill="var(--papel)"/><circle cx="32" cy="32" r="1.5" fill="currentColor"/></>}
      {tipo === "tools" && <><path d="M12 35 8 14 14 8 25 35M30 36 30 9 38 6 38 36M42 35 55 15 59 19 51 39" fill="var(--papel)"/><rect x="7" y="34" width="50" height="19" rx="9.5" fill="var(--verde)"/><circle cx="47" cy="43.5" r="3" fill="var(--papel)"/><path d="M14 43.5H27"/></>}
      {tipo === "collections" && <><rect x="8" y="18" width="40" height="36" rx="3" transform="rotate(-12 28 36)" fill="currentColor"/><rect x="18" y="7" width="38" height="39" rx="3" fill="var(--papel)"/><path d="M21 42Q25 15 39 28T53 14V43H21Z" fill="var(--verde)" stroke="none"/></>}
      {tipo === "perfil" && <><circle cx="32" cy="18" r="11" fill="var(--verde)"/><path d="M10 54v-6q0-14 22-14t22 14v6Z" fill="var(--verde)"/></>}
      {tipo === "buscar" && <><circle cx="26" cy="26" r="18" fill="var(--verde)"/><path d="m39 39 17 17" strokeWidth="6"/><path d="M16 24q2-9 9-10" stroke="var(--papel)"/></>}
      {tipo === "favorito" && <path d="M32 55C23 49 5 34 5 21 5 7 24 5 32 19 41 5 59 7 59 21 59 34 42 49 32 55Z" fill="var(--verde)"/>}
      {tipo === "menu" && <>{[18,32,46].map(y=><path key={y} d={"M9 "+y+" Q18 "+(y-8)+" 27 "+y+" H55"} strokeWidth="5"/>)}</>}
      {tipo === "notificacoes" && <><path d="M13 46Q21 42 21 25a11 11 0 0 1 22 0q0 17 8 21Z" fill="var(--verde)"/><path d="M26 52q6 10 12 0"/><path d="M11 23q-2-8 6-14M53 23q2-8-6-14"/></>}
      {tipo === "capsula" && <g transform="rotate(38 32 32)"><rect x="19" y="5" width="26" height="54" rx="13" fill="var(--verde)"/><path d="M19 32h26"/><path d="M29 16q3-8 6 0l-3 6Z" fill="currentColor" stroke="none"/></g>}
      {tipo === "tema-claro" && <><circle cx="32" cy="32" r="15" fill="var(--verde)"/>{Array.from({length:8},(_,i)=><path key={i} d="M32 4V11" transform={"rotate("+i*45+" 32 32)"}/>)}</>}
      {tipo === "tema-escuro" && <path d="M41 5A27 27 0 1 0 59 42Q26 54 28 24 30 12 41 5Z" fill="var(--verde)"/>}
      {tipo === "salvos" && <><path d="M15 8H49V56L32 43 15 56Z" fill="var(--verde)"/><path d="M28 22q4-10 8 0l-4 9Z" fill="currentColor" stroke="none"/></>}
      {tipo === "fechar" && <path d="m15 15 34 34m0-34L15 49" strokeWidth="5"/>}
      {tipo === "voltar" && <path d="M28 11 9 32l19 21M9 32h46" strokeWidth="5"/>}
      {tipo === "confirmar" && <path d="m12 32 13 13 27-27" strokeWidth="6"/>}
    </g>
  </svg>;
}
