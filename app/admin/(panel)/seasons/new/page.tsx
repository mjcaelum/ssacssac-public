// A-SS-02 새 시즌
import { SeasonForm } from "@/components/admin/SeasonForm";
import { getSeasonForm } from "@/lib/server/queries/admin";

export default async function Page() {
  return <SeasonForm data={await getSeasonForm()} />;
}
