import { StudioNavbar } from "@/components/StudioNavbar";
import { GlobalSettingsForm } from "@/components/GlobalSettingsForm";
import { getGlobalSettings } from "@/lib/firestoreRepo";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const settings = await getGlobalSettings();

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f8fafc]">
      <StudioNavbar />
      <GlobalSettingsForm initialSettings={settings} />
    </div>
  );
}
