// M-C-05 모임 만들기 (Figma ① 2482:23424, ② 2482:23457, 완료 2482:23501). 단계는 화면 상태.
// 모임장인 운영 중 모임이 이미 2개면 만들 수 없다는 안내(GROUP_LIMIT)는 폼이 처음 연 때의 canCreate로만 정한다.
// createGroup 뒤 revalidate로 이 페이지가 다시 그려져도 폼을 떼지 않아 완료 화면이 남는다(QA V6 run F1).
import { getGroupCreateInit } from "@/lib/server/queries/groups";
import { CreateGroupForm } from "./CreateGroupForm";

export default async function NewGroupPage() {
  const { canCreate } = await getGroupCreateInit();
  return <CreateGroupForm canCreate={canCreate} />;
}
