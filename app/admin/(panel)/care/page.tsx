// A-CT-01 이번 주 돌봄. 시즌 ?season=, 주차 ?week=(없으면 오늘이 든 주차)
import { CareView } from "@/components/admin/CareView";
import { NoSeason } from "@/components/admin/NoSeason";
import { pickParam, pickWeek, resolveSeason } from "@/components/admin/season";
import { todaySeoul } from "@/lib/domain/dates";
import { getSeasonWeeks, listSeasons } from "@/lib/server/queries/admin";

export default async function Page({ searchParams }: PageProps<"/admin/care">) {
  const sp = await searchParams;
  const one = pickParam(sp);
  const season = resolveSeason(await listSeasons(), one("season"));
  if (!season) return <NoSeason />;
  const data = await getSeasonWeeks(season.id);
  return <CareView seasonId={season.id} seasonNumber={data.seasonNumber} weeks={data.weeks} week={pickWeek(data.weeks, todaySeoul(), one("week"))} />;
}
