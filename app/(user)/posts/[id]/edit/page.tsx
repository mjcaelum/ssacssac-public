// M-MY-03 게시물 수정 (Figma 2066:10120). 새 기록 폼(M-MY-02)을 수정 모드로 쓴다. 남의 글·없는 글은 getPostForEdit가 notFound.
import { COMPOSE_PLACEHOLDER } from "@/lib/domain/constants";
import { getPostForEdit } from "@/lib/server/queries/feed";
import { ComposeForm } from "../../new/ComposeForm";

export default async function EditPostPage({ params }: PageProps<"/posts/[id]/edit">) {
  const { id } = await params;
  const { input, photoUrls, myPlants } = await getPostForEdit(id);
  return <ComposeForm myPlants={myPlants} preselectedPlantId={null} bodyPlaceholder={COMPOSE_PLACEHOLDER} edit={{ id, input, photoUrls }} />;
}
