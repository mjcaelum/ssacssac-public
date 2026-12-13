// A-GR-01 소모임 관리. ?tab=open|closed, ?q=
import { GroupsAdminView } from "@/components/admin/GroupsAdminView";
import { pickParam } from "@/components/admin/season";
import { listGroupsAdmin } from "@/lib/server/queries/admin-groups";

export default async function Page({ searchParams }: PageProps<"/admin/groups">) {
  const sp = await searchParams;
  const one = pickParam(sp);
  const tab = one("tab") === "closed" ? "closed" : "open";
  const q = one("q") ?? "";
  const cursor = one("cursor");
  const page = await listGroupsAdmin({ tab, q: q || undefined, cursor });
  return <GroupsAdminView tab={tab} q={q} rows={page.items} cursor={cursor} nextCursor={page.nextCursor} />;
}
