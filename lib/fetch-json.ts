/**
 * fetch + JSON that never shows cryptic browser errors (Safari's
 * "The string did not match the expected pattern." happens when a server
 * returns an HTML error page instead of JSON).
 */
export async function fetchJson<T = Record<string, unknown>>(url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T & { error?: string } }> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new Error("You seem to be offline. Check your connection and try again.");
  }
  const text = await res.text();
  let data: T & { error?: string };
  try {
    data = JSON.parse(text);
  } catch {
    if (res.status === 429) throw new Error("Too many tries. Please wait a little and try again.");
    if (res.status >= 500) throw new Error("Our elves are having trouble reaching the North Pole (server error). Please try again in a moment.");
    throw new Error(`Something went wrong (error ${res.status}). Please try again.`);
  }
  return { ok: res.ok, status: res.status, data };
}
