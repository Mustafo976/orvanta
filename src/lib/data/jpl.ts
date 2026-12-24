// NASA/JPL fair use: an identifying User-Agent with contact information, and one request at a time.
// The mailbox is sent to JPL only. The queue is per server instance; responses are cached for 6 hours.
import { CONTACT_EMAIL, USER_AGENT } from "@/lib/config";

let queue: Promise<unknown> = Promise.resolve();

export function jplFetch(url: string): Promise<Response> {
  const next = queue.then(() => fetch(url, {
    headers: { "User-Agent": CONTACT_EMAIL ? `${USER_AGENT} ${CONTACT_EMAIL}` : USER_AGENT },
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(20000),
  }));
  queue = next.catch(() => undefined);
  return next;
}
