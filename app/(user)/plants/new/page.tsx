// M-MG-03 식물 추가. /plants/new?species={id}&name={이름}: 피드 "내 식물로 추가할까요?" 토스트에서 종류를 채워 온다.
// /plants/new?group={groupId}: 소모임 가입 중(v1.6). getPlantForm의 joining 종류로 고정해 채우고, 등록하면 바로 가입한다.
import { SPECIES_QUERY_MAX } from "@/lib/domain/constants";
import { getPlantForm } from "@/lib/server/queries/manage";
import { searchSpecies } from "@/lib/server/actions/plants";
import { PlantForm } from "../PlantForm";

export default async function NewPlantPage({ searchParams }: PageProps<"/plants/new">) {
  const { species: speciesId, name, group } = await searchParams;
  const { joining, ...form } = await getPlantForm(undefined, typeof group === "string" ? group : undefined);
  const id = joining?.speciesId ?? (typeof speciesId === "string" ? speciesId : null);
  const text = joining?.speciesName ?? (typeof name === "string" ? name.trim().slice(0, SPECIES_QUERY_MAX) || null : null);
  const found = id && text ? await searchSpecies(text) : [];
  return <PlantForm {...form} joining={joining} prefill={{ species: found.find((s) => s.id === id) ?? null, name: text }} />;
}
