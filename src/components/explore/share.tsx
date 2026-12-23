"use client";

import { useState } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";

export type ShareData = { text: string; url: string };

/** Official share addresses of each service; nothing is sent until the visitor presses a button. */
export function ShareSheet({ data }: { data: ShareData }) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(data.url);
  const x = encodeURIComponent(data.text);
  const both = encodeURIComponent(`${data.text}\n${data.url}`);
  const links: [string, string][] = [
    ["Telegram", `https://t.me/share/url?url=${u}&text=${x}`],
    ["WhatsApp", `https://wa.me/?text=${both}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ["X", `https://twitter.com/intent/tweet?url=${u}&text=${x}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["VK", `https://vk.com/share.php?url=${u}&title=${x}`],
    ["Reddit", `https://www.reddit.com/submit?url=${u}&title=${x}`],
    ["Email", `mailto:?subject=ORVANTA&body=${both}`],
  ];
  const copy = async () => {
    try { await navigator.clipboard.writeText(`${data.text}\n${data.url}`); setCopied(true); } catch { setCopied(false); }
  };
  const system = async () => {
    try { await navigator.share({ title: "ORVANTA", text: data.text, url: data.url }); } catch { /* sheet closed */ }
  };
  return (
    <>
      <p className="ov-quote" dir="auto">{data.text}<br /><small dir="ltr">{data.url}</small></p>
      <div className="ov-share">
        {links.map(([name, href]) => <a key={name} href={href} target="_blank" rel="noreferrer noopener">{name}</a>)}
        <button onClick={copy}>{copied ? t("x.copied") : t("y.copy")}</button>
        {typeof navigator !== "undefined" && "share" in navigator && <button onClick={system}>{t("y.moreApps")}</button>}
      </div>
      <p className="ov-source">{t("y.instagramNote")}</p>
    </>
  );
}
