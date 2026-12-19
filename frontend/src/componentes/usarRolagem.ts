"use client";
import {useEffect, useState} from "react";

export function usarRolagem() {
  const [compacto, definirCompacto] = useState(false);
  useEffect(() => {
    let anterior = window.scrollY, quadro = 0;
    let parado: ReturnType<typeof setTimeout>|null = null;
    function voltarAoNormal() {
      if (parado) clearTimeout(parado);
      parado = setTimeout(() => definirCompacto(false), 350);
    }
    function atualizar() {
      quadro = 0;
      const y = Math.max(0, window.scrollY);
      const altura = document.documentElement.scrollHeight - window.innerHeight;
      document.documentElement.style.setProperty("--progresso-rolagem", (altura > 0 ? Math.min(1,y/altura) : 0).toString());
      if (y < 60) {
        if (parado) clearTimeout(parado);
        definirCompacto(false);
      } else if (Math.abs(y-anterior) > 5) {
        definirCompacto(true);
        voltarAoNormal();
      }
      anterior = y;
    }
    function rolar() { if (!quadro) quadro = requestAnimationFrame(atualizar); }
    atualizar();
    window.addEventListener("scroll", rolar, {passive:true});
    window.addEventListener("resize", rolar);
    return () => {
      window.removeEventListener("scroll", rolar);
      window.removeEventListener("resize", rolar);
      cancelAnimationFrame(quadro);
      if (parado) clearTimeout(parado);
    };
  }, []);
  return compacto;
}
