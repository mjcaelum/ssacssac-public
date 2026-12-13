// M-C-06 모임 정보 수정 (v1.6 Figma 2487:20589). 식물은 바꿀 수 없다(칩만 보임).
import { redirect } from "next/navigation";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";
import { getGroupManage } from "@/lib/server/queries/groups";
import { GroupEditForm } from "./GroupEditForm";

export default async function GroupEditPage({ params }: PageProps<"/groups/[id]/manage/edit">) {
  const { id } = await params;
  const { group } = await getGroupManage(id);
  if (group.status === "closed") redirect(`/groups/${id}`);
  return (
    <div className={pageShell.default}>
      <NavBar title="모임 정보 수정" backHref={`/groups/${id}/manage`} />
      <GroupEditForm
        id={id}
        speciesName={group.species.name}
        memberCount={group.memberCount}
        initial={{ name: group.name, intro: group.intro, capacity: group.capacity, coverPath: group.coverPath, coverUrl: group.coverUrl, coverCrop: group.coverCrop }}
      />
    </div>
  );
}
