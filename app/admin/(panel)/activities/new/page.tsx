// A-EV-01 새 활동
import { ActivitiesView } from "@/components/admin/ActivitiesView";
import { listActivitiesAdmin } from "@/lib/server/queries/admin-activities";

export default async function Page() {
  return <ActivitiesView rows={await listActivitiesAdmin()} selectedId="new" detail={null} />;
}
