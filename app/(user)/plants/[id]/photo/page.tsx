// M-MG-02 기록 사진에서 고르기. 내 식물이 아니면 getPlantPostPhotos가 notFound.
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";
import { getPlantPostPhotos } from "@/lib/server/queries/manage";
import { PhotoPicker } from "./PhotoPicker";

export default async function PlantPhotoPage({ params }: PageProps<"/plants/[id]/photo">) {
  const { id } = await params;
  const photos = await getPlantPostPhotos(id);
  return (
    <div className={pageShell.default}>
      <div className="bg-bg-subtle">
        <NavBar title="기록 사진에서 고르기" subtle />
      </div>
      <PhotoPicker plantId={id} photos={photos} />
    </div>
  );
}
