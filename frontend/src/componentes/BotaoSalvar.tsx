"use client";
import { useState } from "react";
import { Bookmark, Check } from "lucide-react";
import type { Universo } from "../dados/universos";
import { definirSalvo, usarSalvos } from "../servicos/salvos";

export function BotaoSalvar({ universo, aoAlterar, aoAlternarRemoto, salvoControlado, bloqueado = false, classe = "" }: {
  universo: Universo;
  aoAlterar?: (salvou: boolean) => void;
  aoAlternarRemoto?: (universo: Universo, salvou: boolean) => Promise<void>;
  salvoControlado?: boolean;
  bloqueado?: boolean;
  classe?: string;
}) {
  const salvos = usarSalvos();
  const modoRemoto = salvoControlado !== undefined;
  const salvo = salvoControlado ?? salvos.includes(universo.id);
  const [falha, setFalha] = useState(false);
  function alternar() {
    if (bloqueado) return;
    if (modoRemoto) {
      // O servidor decide: nunca copie favoritos privados para os salvos públicos.
      void aoAlternarRemoto?.(universo, !salvo);
      return;
    }
    try {
      definirSalvo(universo.id, !salvo);
      setFalha(false);
      aoAlterar?.(!salvo);
    } catch { setFalha(true); }
  }
  return <div className={`controle-salvar ${classe}`}>
    <button type="button" className={`salvar-universo ${salvo ? "salvo" : ""}`}
      aria-label={salvo ? `Remover ${universo.nome} dos salvos` : `Salvar ${universo.nome}`}
      title={modoRemoto ? (salvo ? "Remover da conta" : "Salvar na conta") : (salvo ? "Remover dos salvos deste navegador" : "Salvar neste navegador")}
      aria-pressed={salvo} disabled={bloqueado} onClick={alternar}>
      {salvo ? <Check size={21} aria-hidden="true"/> : <Bookmark size={21} aria-hidden="true"/>}
    </button>
    {falha && <p role="alert" className="erro-salvar">Não foi possível salvar neste navegador.</p>}
  </div>;
}
