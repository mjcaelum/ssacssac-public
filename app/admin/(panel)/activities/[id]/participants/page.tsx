// A-EV-02 환경활동 참여 확인. ?filter=all|pending|confirmed, ?cursor=, ?q=(이름·전화번호 뒷자리, 지금 쪽 안에서 거른다)
import { ParticipantsView } from "@/components/admin/ParticipantsView";
import { pickParam } from "@/components/admin/season";
import { listParticipantsAdmin } from "@/lib/server/queries/admin-activities";
import type { ParticipantFilter } from "@/types/contracts";

export default async function Page({ params, searchParams }: PageProps<"/admin/activities/[id]/participants">) {
  const { id } = await params;
  const sp = await searchParams;
  const one = pickParam(sp);
  const f = one("filter");
  const filter: ParticipantFilter = f === "pending" || f === "confirmed" ? f : "all";
  const q = (one("q") ?? "").trim();
  const data = await listParticipantsAdmin(id, filter, one("cursor"));
  const digits = q.replace(/\D/g, "");
  const items = q ? data.items.filter((p) => p.user.nickname.includes(q) || (digits.length >= 2 && !!p.phone && p.phone.replace(/\D/g, "").endsWith(digits))) : data.items;
  return <ParticipantsView data={{ ...data, items }} filter={filter} q={q} cursor={one("cursor")} />;
}
