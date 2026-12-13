"use client";
// M-C-06 멤버 목록: 줄(프로필 44 · 닉네임 · "11.21 가입"), 모임장 줄은 "모임장" 배지와 "모임장 · 11.20 가입", ⋯ 없음.
// ⋯ → 시트(닉네임) "모임장 넘기기" / "모임에서 내보내기"(빨강) → 확인 팝업.
// 넘기면 나는 모임장이 아니라 관리 화면을 못 쓰므로 모임 화면으로 간다. 내보내면 줄을 빼고 토스트.
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { IconMore } from "@/components/icons";
import { Dialog } from "@/components/ui/Dialog";
import { Sheet } from "@/components/ui/Sheet";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { Avatar } from "@/components/user/Avatar";
import { monthDotAt } from "@/components/user/format";
import { LoadingMore, LoadMoreFooter } from "@/components/user/LoadMoreFooter";
import { ManageSheetAction } from "@/components/user/ManageList";
import { NavBar } from "@/components/user/NavBar";
import { RETRY_TEXT } from "@/components/user/uiText";
import { useMorePages } from "@/components/user/useMorePages";
import { GROUPS_LED_MAX } from "@/lib/domain/constants";
import { getGroupMembers, removeMember, transferLeader } from "@/lib/server/actions/group-manage";
import type { GroupMemberRow, Page } from "@/types/contracts";

type Props = { id: string; initial: Page<GroupMemberRow>; memberCount: number; capacity: number };
type Confirm = { kind: "transfer" | "remove"; m: GroupMemberRow };

const FAIL = RETRY_TEXT;
let seq = 0; // 토스트 key: 바뀔 때마다 3초를 다시 센다
// useMorePages는 줄마다 id가 필요하다(멤버는 user.id로 한 번만)
const withIds = (p: Page<GroupMemberRow>): Page<GroupMemberRow & { id: string }> => ({ ...p, items: p.items.map((m) => ({ ...m, id: m.user.id })) });

export function MemberList({ id, initial, memberCount, capacity }: Props) {
  const router = useRouter();
  const load = useCallback(async (cursor: string) => withIds(await getGroupMembers(id, cursor)), [id]);
  const { items, setItems, done, status, setStatus, sentinel } = useMorePages(withIds(initial), load); // 첫 값만 쓰인다
  const [count, setCount] = useState(memberCount);
  const [menu, setMenu] = useState<GroupMemberRow | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<{ id: number; message: string }>();

  const run = async () => {
    if (!confirm) return;
    const { kind, m } = confirm;
    setPending(true);
    const r = await (kind === "transfer" ? transferLeader(id, m.user.id) : removeMember(id, m.user.id)).catch(() => null);
    if (r?.ok && kind === "transfer") return router.replace(`/groups/${id}`);
    setPending(false);
    setConfirm(null);
    if (r?.ok) {
      setItems((prev) => prev.filter((p) => p.user.id !== m.user.id));
      setCount((c) => c - 1);
      setToast({ id: ++seq, message: `${m.user.nickname} 님을 모임에서 내보냈어요` });
    } else {
      // 넘기기의 GROUP_LIMIT은 받는 사람 쪽 제한이라 만들기용 문구 대신 따로 알린다(QA V6 F5, 문구 Claude 결정)
      const message = kind === "transfer" && r?.code === "GROUP_LIMIT" ? `${m.user.nickname} 님은 이미 모임 ${GROUPS_LED_MAX}개의 모임장이에요` : (r?.message ?? FAIL);
      setToast({ id: ++seq, message });
    }
  };

  const nick = confirm?.m.user.nickname ?? "";

  return (
    <>
      <NavBar title={`멤버 ${count}/${capacity}`} backHref={`/groups/${id}/manage`} />
      <main className="pt-2 pb-[max(40px,env(safe-area-inset-bottom))]">
        <ul>
          {items.map((m) => {
            const joined = `${monthDotAt(m.joinedAt)} 가입`;
            const leader = m.role === "leader";
            return (
              <li key={m.user.id} className="flex items-center gap-3 px-gutter py-3">
                <Avatar src={m.user.avatarUrl} className="size-11" />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-body-1-bold text-text-primary">{m.user.nickname}</span>
                    {leader && <span className="shrink-0 rounded-full bg-primitive-grey-900 px-2 lift-py-0.5 text-caption-2-medium text-text-on-brand">모임장</span>}
                  </span>
                  <span className="text-caption-1-regular text-text-tertiary">{leader ? `모임장 · ${joined}` : joined}</span>
                </div>
                {!leader && (
                  <button type="button" aria-label={`${m.user.nickname} 메뉴`} aria-haspopup="dialog" onClick={() => setMenu(m)} className="-m-2 p-2 text-icon-subtle">
                    <IconMore className="size-5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {items.length <= 1 && done && (
          <p className="px-gutter py-10 text-center text-label-regular text-text-tertiary">아직 다른 멤버가 없어요</p>
        )}
        {!done && (
          <LoadMoreFooter variant="underline" sentinel={sentinel} error={status === "error"} onRetry={() => setStatus("idle")}>
            <LoadingMore />
          </LoadMoreFooter>
        )}
      </main>

      <Sheet open={menu !== null} onClose={() => setMenu(null)} title={menu?.user.nickname ?? ""}>
        <div className="pb-4">
          <ManageSheetAction
            label="모임장 넘기기"
            onClick={() => {
              if (menu) setConfirm({ kind: "transfer", m: menu });
              setMenu(null);
            }}
          />
          <ManageSheetAction
            label="모임에서 내보내기"
            danger
            onClick={() => {
              if (menu) setConfirm({ kind: "remove", m: menu });
              setMenu(null);
            }}
          />
        </div>
      </Sheet>
      <Dialog
        open={confirm?.kind === "transfer"}
        onClose={() => setConfirm(null)}
        title={`${nick} 님에게 모임장을 넘길까요?`}
        body="넘기면 모임 관리 메뉴를 쓸 수 없어요."
        pending={pending}
        confirm={{ label: "넘기기", onClick: run }}
      />
      <Dialog
        open={confirm?.kind === "remove"}
        onClose={() => setConfirm(null)}
        title={`${nick} 님을 모임에서 내보낼까요?`}
        body="내보낸 멤버는 이 모임에 다시 가입할 수 없어요. 쓴 글과 댓글은 남아요."
        tone="destructive"
        pending={pending}
        confirm={{ label: "내보내기", onClick: run }}
      />
      {toast && <Toast key={toast.id} message={toast.message} onClose={clearToast} />}
    </>
  );
}
