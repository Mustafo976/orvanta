import type { Metadata } from "next";
export const metadata: Metadata = { title: "Cookie Policy" };
export default function CookiesPage() {
  return (
    <div className="bg-[#060d18] min-h-screen">
      <section className="border-b border-[rgba(127,212,230,0.12)] bg-[#071425]"><div className="container-shell py-14 md:py-20 max-w-4xl"><p className="eyebrow mb-5">Legal</p><h1 className="font-serif text-[40px] md:text-[56px] text-[#f0f5fa] mb-5">Cookie Policy</h1><p className="text-[#b7c9da] leading-8">How ORVANTA uses cookies and local storage.</p></div></section>
      <section className="section-pad"><div className="container-shell max-w-4xl space-y-8 text-[15px] leading-8 text-[#c5d6e6]">
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">Essential</h2><p>Required for sign-in, session security, and core functionality (e.g., Supabase auth cookies). These cannot be disabled in-product because the service would not work securely.</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">Functional preferences</h2><p>Optional. Used to remember settings like language and cookie preferences (stored locally in your browser).</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">Analytics / marketing</h2><p>ORVANTA does not run advertising cookies by default. Analytics cookies are off unless you explicitly enable them and an analytics provider is configured. If no analytics provider is configured, no analytics cookies are set.</p></div>
        <div className="space-panel p-7"><h2 className="font-serif text-[26px] text-[#f0f5fa] mb-3">Managing preferences</h2><p>You can change your choices anytime using the “Cookie preferences” button on the site. You can also clear browser cookies/local storage.</p></div>
      </div></section>
    </div>
  );
}
