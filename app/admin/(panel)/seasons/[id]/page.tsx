// A-SS-02 시즌 설정(수정)
import { notFound } from "next/navigation";
import { SeasonForm } from "@/components/admin/SeasonForm";
import { getSeasonForm } from "@/lib/server/queries/admin";

export default async function Page({ params }: PageProps<"/admin/seasons/[id]">) {
  const { id } = await params;
  const data = await getSeasonForm(id);
  if (!data.season) notFound();
  return <SeasonForm data={data} key={id} />;
}
