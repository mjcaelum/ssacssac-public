// A-AP-01 신청 명단. 시즌은 ?season=, 검색 ?q=, 앱 연결 ?matched=1|0, 쪽 ?page=
import { ApplicantsView } from "@/components/admin/ApplicantsView";
import { getSeasonForm, listApplicants, listSeasons } from "@/lib/server/queries/admin";
import { NoSeason } from "@/components/admin/NoSeason";
import { pickParam, resolveSeason } from "@/components/admin/season";

export default async function Page({ searchParams }: PageProps<"/admin/applicants">) {
  const sp = await searchParams;
  const one = pickParam(sp);
  const season = resolveSeason(await listSeasons(), one("season"));
  if (!season) return <NoSeason />;
  const matched = one("matched") === "1" ? "1" : one("matched") === "0" ? "0" : null;
  const page = Math.max(1, Number(one("page")) || 1);
  const q = one("q") ?? "";
  const [data, form] = await Promise.all([
    listApplicants(season.id, { q: q || undefined, page, matched: matched === null ? undefined : matched === "1" }),
    getSeasonForm(season.id),
  ]);
  return <ApplicantsView seasonId={season.id} seasonNumber={season.number} data={data} speciesOptions={form.speciesOptions} q={q} matched={matched} page={page} />;
}
