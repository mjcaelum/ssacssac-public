// M-C-02 소모임 화면 (Figma 멤버 2512:31479, 가입 전 2482:22146, 정원 마감 2482:22236, 가입 완료 2482:23102, 모임장 2482:22468).
// 하단 탭이 없는 하위 화면. ?board= 게시판 칩(없거나 모르는 값이면 전체), ?joined=1 / ?joinError=코드는 식물 추가(가입 중)에서 돌아올 때.
import { getGroupPosts } from "@/lib/server/actions/groups";
import { getGroup } from "@/lib/server/queries/groups";
import { GroupView } from "./GroupView";

export default async function GroupPage({ params, searchParams }: PageProps<"/groups/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const group = await getGroup(id);
  const boardId = group.boards.find((b) => b.id === sp.board)?.id ?? null;
  const posts = await getGroupPosts(id, boardId);
  return (
    <GroupView
      group={group}
      boardId={boardId}
      posts={posts}
      joined={sp.joined === "1"}
      joinError={typeof sp.joinError === "string" ? sp.joinError : null}
    />
  );
}
