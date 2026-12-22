import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n/server";
import { t as translate } from "@/lib/i18n/messages";
export const metadata: Metadata = { title: "Contact" };
export default async function ContactPage() {
  const locale = await getLocale();
  const tr = (key: string) => translate(locale, key);
  return (
    <div className="bg-[#060d18] min-h-screen">
      <section className="border-b border-[rgba(127,212,230,0.12)] bg-[#071425]"><div className="container-shell py-14 md:py-20 max-w-4xl"><p className="eyebrow mb-5">Contact</p><h1 className="font-serif text-[40px] md:text-[56px] text-[#f0f5fa] mb-5">{tr("legal.contact")}</h1><p className="text-[#b7c9da] leading-8">{tr("legal.contactIntro")}</p></div></section>
      <section className="section-pad"><div className="container-shell max-w-4xl space-y-6 text-[15px] leading-8 text-[#c5d6e6]">
        <div className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#f0f5fa] mb-2">{tr("legal.email")}</h2><p><a className="text-[#9fd3e2] underline" href="mailto:contact@orvanta.org">contact@orvanta.org</a></p><p className="text-[13px] text-[#9ab0c5] mt-2">{tr("legal.ownerAction")}</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[24px] text-[#f0f5fa] mb-2">{tr("legal.dataPrivacyRequests")}</h2><p>Include your account email and the request type (access/export/deletion/correction). We may verify identity before processing.</p></div>
      </div></section>
    </div>
  );
}
