// The medical card stays in this browser: it is never sent anywhere unless the owner shares a message.
export type MedCard = { name: string; blood: string; allergies: string; medicines: string; conditions: string; contact1: string; phone1: string; contact2: string; phone2: string };

export const EMPTY_CARD: MedCard = { name: "", blood: "", allergies: "", medicines: "", conditions: "", contact1: "", phone1: "", contact2: "", phone2: "" };
export const BLOOD = ["O(I) Rh+", "O(I) Rh−", "A(II) Rh+", "A(II) Rh−", "B(III) Rh+", "B(III) Rh−", "AB(IV) Rh+", "AB(IV) Rh−"];

const STORE = "orvanta-medcard-v1";
const listeners = new Set<() => void>();
export const readCard = () => { try { return localStorage.getItem(STORE) ?? ""; } catch { return ""; } };
export const noCard = () => "";
export const watchCard = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export function parseCard(text: string): MedCard {
  try { return { ...EMPTY_CARD, ...JSON.parse(text || "{}") }; } catch { return EMPTY_CARD; }
}
// Health data is written only after the person has agreed; removing the card withdraws the agreement.
const CONSENT = "orvanta-medcard-consent-v1";
export const readConsent = () => { try { return localStorage.getItem(CONSENT) ?? ""; } catch { return ""; } };
export function writeConsent(agreed: boolean) {
  try {
    if (agreed) localStorage.setItem(CONSENT, new Date().toISOString().slice(0, 10));
    else localStorage.removeItem(CONSENT);
  } catch { return; }
  listeners.forEach((f) => f());
}

export function writeCard(card: MedCard) {
  try {
    if (Object.values(card).some(Boolean)) localStorage.setItem(STORE, JSON.stringify(card));
    else localStorage.removeItem(STORE);
  } catch { return; }
  listeners.forEach((f) => f());
}
