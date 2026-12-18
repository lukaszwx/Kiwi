"use client";
import { useSyncExternalStore } from "react";
import { IconeKiwi } from "./IconeKiwi";

const eventoTema = "kiwi:tema";
const chaveTema = "kiwi:tema:v1";
function observar(ouvinte: () => void) {
  window.addEventListener(eventoTema, ouvinte);
  return () => window.removeEventListener(eventoTema, ouvinte);
}
function temaAtual() { return document.documentElement.dataset.tema === "escuro"; }
function temaServidor() { return false; }

export function ControleTema() {
  const escuro = useSyncExternalStore(observar, temaAtual, temaServidor);
  function alternar(botao: HTMLButtonElement) {
    const raiz = document.documentElement;
    const novo = temaAtual() ? "claro" : "escuro";
    const aplicar = () => {
      raiz.dataset.tema = novo;
      try { localStorage.setItem(chaveTema, novo); } catch { /* Preferência não é essencial. */ }
      window.dispatchEvent(new Event(eventoTema));
    };
    const doc = document as Document & {startViewTransition?: (acao: () => void) => {finished: Promise<void>}};
    if (!doc.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches || raiz.classList.contains("trocando-tema")) {
      aplicar(); return;
    }
    const caixa = botao.getBoundingClientRect();
    const x = caixa.left + caixa.width / 2, y = caixa.top + caixa.height / 2;
    raiz.style.setProperty("--origem-x", x + "px");
    raiz.style.setProperty("--origem-y", y + "px");
    raiz.style.setProperty("--raio-tema", Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y)) + "px");
    raiz.classList.add("trocando-tema");
    try {
      const transicao = doc.startViewTransition(aplicar);
      void transicao.finished.catch(() => {}).finally(() => raiz.classList.remove("trocando-tema"));
    } catch { raiz.classList.remove("trocando-tema"); aplicar(); }
  }
  return <button className="controle-tema botao-icone" type="button" aria-label={escuro ? "Ativar tema claro" : "Ativar tema escuro"} aria-pressed={escuro} onClick={e => alternar(e.currentTarget)}><IconeKiwi tipo={escuro ? "tema-claro" : "tema-escuro"} width="24" height="24"/></button>;
}
