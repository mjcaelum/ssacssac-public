// M-ST-01 설정 (Figma 2071:12083). 홈 상단 설정 아이콘·MY ☰에서 연다.
import { getSettings } from "@/lib/server/queries/settings";
import { SettingsView } from "./SettingsView";

export default async function SettingsPage() {
  return <SettingsView settings={await getSettings()} />;
}
