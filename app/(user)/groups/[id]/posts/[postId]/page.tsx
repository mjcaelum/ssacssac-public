// M-C-09 모임 게시글 상세 · 댓글 (Figma 2482:23327).
import { notFound } from "next/navigation";
import { getGroup, getGroupPost } from "@/lib/server/queries/groups";
import { GroupPostView } from "./GroupPostView";

export default async function GroupPostPage({ params }: PageProps<"/groups/[id]/posts/[postId]">) {
  const { id, postId } = await params;
  // shortcut: GroupPostDetail에 모임 닫힘·내보냄이 없어 getGroup을 같이 읽는다(QA V6 F3). 서버에 그 값이 생기면 getGroup을 뺀다
  const [post, group] = await Promise.all([getGroupPost(postId), getGroup(id)]);
  if (post.groupId !== id) notFound();
  return <GroupPostView post={post} isLeader={post.viewerRole === "leader"} closed={group.status === "closed"} banned={group.me.banned} />;
}
