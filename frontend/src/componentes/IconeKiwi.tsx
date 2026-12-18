import type { SVGProps } from "react";

export type TipoIcone = "home" | "discover" | "radio" | "tools" | "collections" | "perfil" | "buscar" | "favorito";
// Geometria inspirada nos conceitos vetoriais aprovados, sem emojis.
export function IconeKiwi({ tipo, ...props }: SVGProps<SVGSVGElement> & {tipo: TipoIcone}) {
  return <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" {...props}>
    <g stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      {tipo === "home" && <><path d="M8 29 32 9 56 29V54H39V38H25V54H8Z" fill="var(--verde)"/><path d="M28 23Q32 14 36 23Q32 31 28 23Z" fill="currentColor" stroke="none"/></>}
      {tipo === "discover" && <><circle cx="32" cy="32" r="25" fill="var(--verde)"/><path d="M44 20 38 38 20 44 26 26Z" fill="var(--papel)"/><circle cx="32" cy="32" r="2" fill="currentColor"/></>}
      {tipo === "radio" && <><circle cx="32" cy="32" r="26" fill="var(--verde)"/>{Array.from({length:10},(_,i)=><ellipse key={i} cx="32" cy="14" rx="2" ry="4" fill="currentColor" stroke="none" transform={`rotate(${i*36} 32 32)`}/>)}<circle cx="32" cy="32" r="8" fill="var(--papel)"/><circle cx="32" cy="32" r="1.5" fill="currentColor"/></>}
      {tipo === "tools" && <><path d="M12 35 8 14 14 8 25 35M30 36 30 9 38 6 38 36M42 35 55 15 59 19 51 39" fill="var(--papel)"/><rect x="7" y="34" width="50" height="19" rx="9.5" fill="var(--verde)"/><circle cx="47" cy="43.5" r="3" fill="var(--papel)"/><path d="M14 43.5H27"/></>}
      {tipo === "collections" && <><rect x="8" y="18" width="40" height="36" rx="3" transform="rotate(-12 28 36)" fill="currentColor"/><rect x="18" y="7" width="38" height="39" rx="3" fill="var(--papel)"/><path d="M21 42Q25 15 39 28T53 14V43H21Z" fill="var(--verde)" stroke="none"/></>}
      {tipo === "perfil" && <><circle cx="32" cy="18" r="11" fill="var(--verde)"/><path d="M10 54v-6q0-14 22-14t22 14v6Z" fill="var(--verde)"/></>}
      {tipo === "buscar" && <><circle cx="26" cy="26" r="18" fill="var(--verde)"/><path d="m39 39 17 17" strokeWidth="6"/><path d="M16 24q2-9 9-10" stroke="var(--papel)"/></>}
      {tipo === "favorito" && <path d="M32 55C23 49 5 34 5 21 5 7 24 5 32 19 41 5 59 7 59 21 59 34 42 49 32 55Z" fill="var(--verde)"/>}
    </g>
  </svg>;
}
