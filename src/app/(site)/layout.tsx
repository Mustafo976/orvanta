import { Header } from "@/components/layout/Header";
import { SiteShell } from "@/components/layout/SiteShell";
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
    <SiteShell>
      <Header userEmail={email} />
      {children}
    </SiteShell>
  );
}
