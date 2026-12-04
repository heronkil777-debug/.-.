/** Chamadas do navegador para a própria API. Sempre mesma origem. */

export async function pegar<T>(url: string, sinal?: AbortSignal): Promise<T> {
  const r = await fetch(url, { cache: "no-store", signal: sinal });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((json as { erro?: string }).erro ?? `erro ${r.status}`);
  return json as T;
}

export async function mandar<T>(
  url: string,
  metodo: "POST" | "PATCH" | "PUT" | "DELETE",
  corpo?: unknown,
): Promise<T> {
  const r = await fetch(url, {
    method: metodo,
    headers: corpo ? { "Content-Type": "application/json" } : undefined,
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((json as { erro?: string }).erro ?? `erro ${r.status}`);
  return json as T;
}
