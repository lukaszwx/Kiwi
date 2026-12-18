"use client";
import { useState } from "react";
import { Bookmark, Check } from "lucide-react";
import type { Universo } from "../dados/universos";
import { definirSalvo, usarSalvos } from "../servicos/salvos";

export function BotaoSalvar({ universo, aoAlterar, aoAlternarRemoto, classe = "" }: {
  universo: Universo;
  aoAlterar?: (salvou: boolean) => void;
  aoAlternarRemoto?: (universo: Universo, salvou: boolean) => Promise<void>;
  classe?: string;
}) {
  const salvos = usarSalvos();
  const salvo = salvos.includes(universo.id);
  const [falha, setFalha] = useState(false);
  function alternar() {
    try {
      definirSalvo(universo.id, !salvo);
      setFalha(false);
      aoAlterar?.(!salvo);
      void aoAlternarRemoto?.(universo, !salvo);
    } catch { setFalha(true); }
  }
  return <div className={`controle-salvar ${classe}`}>
    <button type="button" className={`salvar-universo ${salvo ? "salvo" : ""}`}
      aria-label={salvo ? `Remover ${universo.nome} dos salvos` : `Salvar ${universo.nome}`}
      title={salvo ? "Remover dos salvos deste navegador" : "Salvar neste navegador"}
      aria-pressed={salvo} onClick={alternar}>
      {salvo ? <Check size={21} aria-hidden="true"/> : <Bookmark size={21} aria-hidden="true"/>}
    </button>
    {falha && <p role="alert" className="erro-salvar">Não foi possível salvar neste navegador.</p>}
  </div>;
}
