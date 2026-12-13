// M-FD-02 게시물 상세 · 댓글 (Figma 2066:9986, 댓글 삭제 확인 2097:13481). 없는 글·남의 나만 보기 글은 getPost가 notFound.
// ?suggest={이름}&species={id}: 새 기록을 올린 직후 "내 식물로 추가할까요?" 토스트.
import { getPost } from "@/lib/server/queries/feed";
import { PostView } from "./PostView";

export default async function PostPage({ params, searchParams }: PageProps<"/posts/[id]">) {
  const [{ id }, { suggest, species }] = await Promise.all([params, searchParams]);
  const post = await getPost(id);
  return (
    <PostView
      post={post}
      suggest={typeof suggest === "string" && suggest ? { name: suggest, speciesId: typeof species === "string" ? species : null } : null}
    />
  );
}
