export async function consultationRpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("Consultation storage is unavailable");

  const response = await fetch(new URL(`/rest/v1/rpc/${name}`, url), {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) throw new Error(`Consultation storage returned HTTP ${response.status}`);
  return response.json() as Promise<T>;
}
