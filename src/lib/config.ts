// Launch settings in one place.

/** Accounts stay switched off until a responsible adult operator and e-mail delivery are in place. */
export const ACCOUNTS_ENABLED = process.env.NEXT_PUBLIC_ACCOUNTS === "on";

/** A private mailbox for privacy requests. Empty until the owner sets it in the hosting settings. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";

export const SITE = "https://orvanta-blush.vercel.app";

/** How we introduce ourselves to the data services. */
export const USER_AGENT = `ORVANTA/1.6.1 (${SITE}${CONTACT_EMAIL ? `; ${CONTACT_EMAIL}` : ""})`;

/** Our own first-aid instructions stay hidden until a qualified person has reviewed them; official pages are linked instead. */
export const FIRST_AID_TEXT = process.env.NEXT_PUBLIC_FIRST_AID === "on";
