// M-MG-04 식물 정보 수정 (Figma 2066:10592). 내 식물이 아니면 getPlantForm이 notFound.
import { getPlantForm } from "@/lib/server/queries/manage";
import { PlantForm } from "../../PlantForm";

export default async function EditPlantPage({ params }: PageProps<"/plants/[id]/edit">) {
  const { id } = await params;
  return <PlantForm {...(await getPlantForm(id))} />;
}
