// Launch settings in one place.

/** Accounts stay switched off until a responsible adult operator and e-mail delivery are in place. */
export const ACCOUNTS_ENABLED = process.env.NEXT_PUBLIC_ACCOUNTS === "on";

/** A private mailbox for privacy requests. Empty until the owner sets it in the hosting settings. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";

export const SITE = "https://orvanta-blush.vercel.app";

/** How we introduce ourselves to the data services. */
export const USER_AGENT = `ORVANTA/1.8.0 (${SITE})`;

/** Our own first-aid instructions stay hidden until a qualified person has reviewed them; official pages are linked instead. */
/**
 * News headlines and the day chronicle are off: Vietnam's Decree 147/2024, Art. 24(3), requires a licence for a personal
 * website that publishes aggregated information. Switch on only after a lawyer has answered for the operator's country.
 */
export const NEWS_ENABLED = process.env.NEXT_PUBLIC_NEWS === "on";

export const FIRST_AID_TEXT = process.env.NEXT_PUBLIC_FIRST_AID === "on";
