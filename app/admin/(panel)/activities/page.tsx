// A-EV-01 환경활동 목록(고른 활동 없음). /new, /[id]도 같은 화면
import { ActivitiesView } from "@/components/admin/ActivitiesView";
import { listActivitiesAdmin } from "@/lib/server/queries/admin-activities";

export default async function Page() {
  return <ActivitiesView rows={await listActivitiesAdmin()} selectedId={null} detail={null} />;
}
