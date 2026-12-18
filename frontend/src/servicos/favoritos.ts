import { universos, type IdUniverso } from "../dados/universos";

const permitidos = new Set<string>(universos.map(universo => universo.id));
export const apiFavoritosConfigurada = !!process.env.NEXT_PUBLIC_API_URL?.trim();

function urlApi(caminho: string): string | null {
  const base = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/$/, "");
  return base ? `${base}${caminho}` : null;
}

async function requisitar(token: string, caminho: string, metodo = "GET", signal?: AbortSignal) {
  const url = urlApi(caminho);
  if (!url) throw new Error("API nao configurada");
  const resposta = await fetch(url, {
    method: metodo,
    signal,
    cache: "no-store",
    headers: {Authorization: `Bearer ${token}`},
  });
  if (!resposta.ok) throw new Error(`Falha ao sincronizar favoritos: ${resposta.status}`);
  return resposta.json();
}

export async function listarRemotos(token: string, signal?: AbortSignal): Promise<IdUniverso[]> {
  const corpo = await requisitar(token, "/api/v1/favoritos", "GET", signal);
  const dados = corpo?.dados;
  if (!Array.isArray(dados)) throw new Error("Resposta de favoritos invalida");
  return [...new Set(dados.filter((id): id is IdUniverso => typeof id === "string" && permitidos.has(id)))];
}

export async function alterarRemoto(token: string, id: IdUniverso, salvar: boolean): Promise<void> {
  await requisitar(token, `/api/v1/favoritos/${encodeURIComponent(id)}`, salvar ? "PUT" : "DELETE");
}
