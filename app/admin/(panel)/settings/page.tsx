// A-ST-01 서비스 설정
import { SettingsForm } from "@/components/admin/SettingsForm";
import { getServiceSettings } from "@/lib/server/queries/admin";

export default async function Page() {
  return <SettingsForm settings={await getServiceSettings()} />;
}
