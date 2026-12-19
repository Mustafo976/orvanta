import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { createClient } from "@/lib/supabase/server";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  let email: string | null = null;
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    email = data.user?.email ?? null;
  } catch {
    // Supabase not configured in local build without env; render public layout.
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#060d18] text-[#eef3f8]">
      <Header userEmail={email} />
      <main className="flex-1">{children}</main>
      <Footer />
      <ServiceWorkerRegister />
    </div>
  );
}
