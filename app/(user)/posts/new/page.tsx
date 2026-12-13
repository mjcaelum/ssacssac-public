// M-MY-02 새 게시물 작성 (Figma 2066:10075, 식물 선택 시트 2066:10426). /posts/new?plant={id}&care={week}
import { getComposeInit } from "@/lib/server/queries/feed";
import { ComposeForm } from "./ComposeForm";

export default async function NewPostPage({ searchParams }: PageProps<"/posts/new">) {
  const { plant, care } = await searchParams;
  const init = await getComposeInit({
    plantId: typeof plant === "string" ? plant : undefined,
    careWeek: typeof care === "string" ? Number(care) : undefined,
  });
  return <ComposeForm {...init} />;
}
