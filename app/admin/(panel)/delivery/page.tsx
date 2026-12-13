// A-DL-01 배송 관리. 시즌 ?season=, 단계 ?stage=, 검색 ?q=
import { DeliveryView } from "@/components/admin/DeliveryView";
import { listDeliveries, listSeasons } from "@/lib/server/queries/admin";
import { stages } from "@/components/admin/format";
import { NoSeason } from "@/components/admin/NoSeason";
import { pickParam, resolveSeason } from "@/components/admin/season";

export default async function Page({ searchParams }: PageProps<"/admin/delivery">) {
  const sp = await searchParams;
  const one = pickParam(sp);
  const season = resolveSeason(await listSeasons(), one("season"));
  if (!season) return <NoSeason />;
  const stage = stages.find((s) => s === one("stage")) ?? null;
  const q = one("q") ?? "";
  const data = await listDeliveries(season.id, { stage: stage ?? undefined, q: q || undefined });
  return <DeliveryView seasonId={season.id} seasonNumber={season.number} data={data} stage={stage} q={q} />;
}
