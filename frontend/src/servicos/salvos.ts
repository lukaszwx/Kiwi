"use client";
import { useMemo, useSyncExternalStore } from "react";
import { universos, type IdUniverso } from "../dados/universos";

// Só guardamos identificadores de conteúdo público. Nenhum token, UID,
// dado pessoal ou informação de permissão fica no armazenamento local.
const CHAVE = "kiwi:salvos-publicos:v1";
const EVENTO = "kiwi:salvos-alterados";
const permitidos = new Set<string>(universos.map(u => u.id));

function ler(): string {
  if (typeof window === "undefined") return "[]";
  try { return window.localStorage.getItem(CHAVE) ?? "[]"; }
  catch { return "[]"; }
}

function interpretar(valor: string): IdUniverso[] {
  try {
    const dados: unknown = JSON.parse(valor);
    return Array.isArray(dados) ? [...new Set(dados.filter((id): id is IdUniverso =>
      typeof id === "string" && permitidos.has(id)))] : [];
  } catch { return []; }
}

function observar(notificar: () => void) {
  const alteracaoExterna = (evento: StorageEvent) => { if (evento.key === CHAVE || evento.key === null) notificar(); };
  window.addEventListener("storage", alteracaoExterna);
  window.addEventListener(EVENTO, notificar);
  return () => {
    window.removeEventListener("storage", alteracaoExterna);
    window.removeEventListener(EVENTO, notificar);
  };
}

export function definirSalvo(id: IdUniverso, salvar: boolean): void {
  if (!permitidos.has(id)) return;
  // Lemos o estado atual para evitar sobrescrever outra alteração recente.
  const atuais = interpretar(window.localStorage.getItem(CHAVE) ?? "[]");
  const novos = salvar ? [...new Set([...atuais, id])] : atuais.filter(item => item !== id);
  window.localStorage.setItem(CHAVE, JSON.stringify(novos));
  window.dispatchEvent(new Event(EVENTO));
}

export function substituirSalvos(ids: IdUniverso[]): void {
  const validos = [...new Set(ids.filter(id => permitidos.has(id)))];
  window.localStorage.setItem(CHAVE, JSON.stringify(validos));
  window.dispatchEvent(new Event(EVENTO));
}

export function lerSalvosLocais(): IdUniverso[] {
  return interpretar(window.localStorage.getItem(CHAVE) ?? "[]");
}

export function usarSalvos(): IdUniverso[] {
  const valor = useSyncExternalStore(observar, ler, () => "[]");
  return useMemo(() => interpretar(valor), [valor]);
}
