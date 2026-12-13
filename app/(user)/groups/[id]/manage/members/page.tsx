// M-C-06 멤버 (v1.6 Figma 2482:23621, 멤버 메뉴 2482:23666, 모임장 넘기기 확인 2482:23775). 모임장 맨 위, 나머지는 가입한 순 20명씩.
import { redirect } from "next/navigation";
import { getGroupMembers } from "@/lib/server/actions/group-manage";
import { getGroupManage } from "@/lib/server/queries/groups";
import { MemberList } from "./MemberList";
import { pageShell } from "@/components/user/pageShell";

export default async function GroupMembersPage({ params }: PageProps<"/groups/[id]/manage/members">) {
  const { id } = await params;
  const { group } = await getGroupManage(id);
  if (group.status === "closed") redirect(`/groups/${id}`);
  const first = await getGroupMembers(id);
  return (
    <div className={pageShell.default}>
      <MemberList id={id} initial={first} memberCount={group.memberCount} capacity={group.capacity} />
    </div>
  );
}
