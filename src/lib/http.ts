// Asking our own data routes so that a weak connection does not empty the screen:
// a stalled or failed request is tried again, and the last good answer is kept for when nothing gets through.
import { fetchRetry } from "./weather";

const STORE = "orvanta-data";
export type Answer<T> = { data: T; /** Set when the network failed and this is an earlier answer. */ savedAt?: number };

export async function getData<T>(url: string, signal?: AbortSignal, key = url): Promise<Answer<T>> {
  const slot = `/saved-data?k=${encodeURIComponent(key)}`;
  let failure: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetchRetry(url, signal, 15000);
      const data = JSON.parse(res.text);
      if (res.ok) {
        // Kept in the background; private windows and old browsers may have no Cache storage.
        globalThis.caches?.open(STORE).then((c) => c.put(slot, new Response(res.text, { headers: { "x-saved": String(Date.now()) } }))).catch(() => {});
        return { data: data as T };
      }
      failure = new Error(data?.error || String(res.status));
      if (res.status < 500) break;
    } catch (e) {
      if (signal?.aborted) throw e;
      failure = e;
    }
  }
  const saved = await globalThis.caches?.open(STORE).then((c) => c.match(slot)).catch(() => undefined);
  if (saved) return { data: (await saved.json()) as T, savedAt: Number(saved.headers.get("x-saved")) };
  throw failure;
}
