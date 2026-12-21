import { redirect } from "next/navigation";
import { DashboardChrome } from "@/components/dashboard-chrome";
import { getAuthUser } from "@/lib/auth";
import { getMyStore } from "@/lib/data";
import { getLocale } from "@/lib/i18n";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured()) redirect("/login");

  const user = await getAuthUser();
  if (!user) redirect("/login?next=/dashboard");

  const store = await getMyStore();
  if (!store) redirect("/onboarding");

  const locale = await getLocale();

  return (
    <DashboardChrome locale={locale} user={user} store={store}>
      {children}
    </DashboardChrome>
  );
}
