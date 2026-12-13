// M-C-06 환경활동 고르기 (v1.6 Figma 2482:23730). 노출 중이고 모집 중인 활동 중 하나, 또는 "모임에 보여 주지 않기".
import { redirect } from "next/navigation";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";
import { getGroupManage, getSelectableActivities } from "@/lib/server/queries/groups";
import { ActivityPicker } from "./ActivityPicker";

export default async function GroupActivityPage({ params }: PageProps<"/groups/[id]/manage/activity">) {
  const { id } = await params;
  const [{ group, selectedActivity }, activities] = await Promise.all([getGroupManage(id), getSelectableActivities()]);
  if (group.status === "closed") redirect(`/groups/${id}`);
  return (
    <div className={pageShell.default}>
      <NavBar title="환경활동 고르기" backHref={`/groups/${id}/manage`} />
      <ActivityPicker id={id} activities={activities} current={selectedActivity?.id ?? null} />
    </div>
  );
}
