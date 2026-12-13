// A-CT-02 싹싹레터. 시즌 ?season=, 탭 ?tab=env(0주), 주차 ?week=
import { GuideView } from "@/components/admin/GuideView";
import { NoSeason } from "@/components/admin/NoSeason";
import { pickParam, pickWeek, resolveSeason } from "@/components/admin/season";
import { todaySeoul } from "@/lib/domain/dates";
import { getSeasonWeeks, listSeasons } from "@/lib/server/queries/admin";

export default async function Page({ searchParams }: PageProps<"/admin/guide">) {
  const sp = await searchParams;
  const one = pickParam(sp);
  const season = resolveSeason(await listSeasons(), one("season"));
  if (!season) return <NoSeason />;
  const data = await getSeasonWeeks(season.id);
  return <GuideView seasonId={season.id} data={data} week={pickWeek(data.weeks, todaySeoul(), one("week"))} tab={one("tab") === "env" ? "env" : "tips"} />;
}
