import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import { CookieBanner } from "@/components/legal/CookieBanner";
import { createClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { getDir } from "@/lib/i18n/config";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const dir = getDir(locale);
  let email: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    email = data.user?.email ?? null;
  } catch {
    // Supabase not configured in local build without env; render public layout.
  }

  return (
    <LocaleProvider locale={locale} dir={dir}>
      <div className="min-h-screen flex flex-col bg-[#060d18] text-[#eef3f8]" dir={dir}>
        <Header userEmail={email} locale={locale} />
        <main className="flex-1">{children}</main>
        <Footer />
        <CookieBanner />
        <ServiceWorkerRegister />
      </div>
    </LocaleProvider>
  );
}
