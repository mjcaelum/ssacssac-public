// A-EV-01 활동 수정
import { ActivitiesView } from "@/components/admin/ActivitiesView";
import { getActivityAdmin, listActivitiesAdmin } from "@/lib/server/queries/admin-activities";

export default async function Page({ params }: PageProps<"/admin/activities/[id]">) {
  const { id } = await params;
  const [rows, detail] = await Promise.all([listActivitiesAdmin(), getActivityAdmin(id)]); // 없는 id면 getActivityAdmin이 notFound
  return <ActivitiesView rows={rows} selectedId={id} detail={detail} />;
}
