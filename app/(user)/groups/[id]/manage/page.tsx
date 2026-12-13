// M-C-06 모임 관리 (v1.6 Figma 2482:23541, 모임 닫기 확인 2482:23580). 모임장만: getGroupManage가 아니면 /groups/{id}로 보낸다.
// 닫힌 모임은 바꿀 것이 없어(서버가 GROUP_CLOSED) 모임 화면으로 돌려보낸다.
import { redirect } from "next/navigation";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";
import { getGroupManage } from "@/lib/server/queries/groups";
import { ManageView } from "./ManageView";

export default async function GroupManagePage({ params }: PageProps<"/groups/[id]/manage">) {
  const { id } = await params;
  const { group, selectedActivity } = await getGroupManage(id);
  if (group.status === "closed") redirect(`/groups/${id}`);
  return (
    <div className={pageShell.default}>
      <NavBar title="모임 관리" backHref={`/groups/${id}`} />
      <ManageView
        id={id}
        name={group.name}
        members={`${group.memberCount}/${group.capacity}`}
        // 시안 "4개" = 전체 + 공지 + 직접 만든 게시판(전체는 DB 줄이 아니라 +1)
        boards={`${group.boards.length + 1}개`}
        // 모집이 끝난 활동도 고른 그대로 보인다(selectedActivity, isOpen으로 구분)
        activity={selectedActivity ? `${selectedActivity.title}${selectedActivity.isOpen ? "" : " · 마감"}` : "고르지 않음"}
      />
    </div>
  );
}
