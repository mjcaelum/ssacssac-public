// A-CT-03 식물 정보. ?filter=seed|admin, ?q=, ?page=, ?id=(고른 식물, new면 추가)
import { redirect } from "next/navigation";
import { SpeciesView } from "@/components/admin/SpeciesView";
import { pickParam } from "@/components/admin/season";
import { listSpecies } from "@/lib/server/queries/admin";
import { lastPageOf } from "@/components/admin/format";
import type { SpeciesFilter } from "@/types/contracts";

export default async function Page({ searchParams }: PageProps<"/admin/species">) {
  const sp = await searchParams;
  const one = pickParam(sp);
  const filter: SpeciesFilter = one("filter") === "seed" ? "seed" : one("filter") === "admin" ? "admin" : "all";
  const page = Math.max(1, Number(one("page")) || 1);
  const q = one("q") ?? "";
  const id = one("id");
  const created = one("created") === "1";
  const data = await listSpecies({ q: q || undefined, page, filter });
  if (id && id !== "new" && !data.rows.some((r) => r.id === id)) {
    // 방금 저장한 식물처럼 주소에 쪽 번호가 없을 때: 다른 쪽에서 찾아 그 쪽으로 보낸다(없으면 아무것도 고르지 않은 채 연다)
    const last = lastPageOf(data.total);
    for (let p = 1; p <= last; p++) {
      if (p === page) continue;
      if ((await listSpecies({ q: q || undefined, page: p, filter })).rows.some((r) => r.id === id)) {
        const u = new URLSearchParams({ id });
        if (filter !== "all") u.set("filter", filter);
        if (q) u.set("q", q);
        if (p > 1) u.set("page", String(p));
        if (created) u.set("created", "1");
        redirect(`/admin/species?${u}`);
      }
    }
  }
  return <SpeciesView data={data} filter={filter} q={q} page={page} selectedId={id ?? null} created={created} />;
}
