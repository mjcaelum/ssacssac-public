"use client";
// M-C-06 관리 목록 본문. 모임 닫기 → 빨간 확인 팝업(시안 2482:23580, 제목만) → closeGroup → 모임 화면(읽기 전용 안내는 그 화면 몫).
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { ManageDivider, ManageNote, ManageRow, ManageSection } from "@/components/user/ManageList";
import { RETRY_TEXT } from "@/components/user/uiText";
import { closeGroup } from "@/lib/server/actions/group-manage";

type Props = { id: string; name: string; members: string; boards: string; activity: string };

export function ManageView({ id, name, members, boards, activity }: Props) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();
  const base = `/groups/${id}/manage`;

  const onClose = async () => {
    setPending(true);
    const r = await closeGroup(id).catch(() => null);
    if (r?.ok) return router.replace(`/groups/${id}`);
    setPending(false);
    setConfirm(false);
    setToast(r?.message ?? RETRY_TEXT);
  };

  return (
    <main className="flex flex-col gap-7 pt-2 pb-[max(40px,env(safe-area-inset-bottom))]">
      <ManageSection title="모임">
        <ManageRow label="모임 정보" value={name} href={`${base}/edit`} />
        <ManageRow label="멤버" value={members} href={`${base}/members`} />
        <ManageRow label="게시판" value={boards} href={`${base}/boards`} />
        <ManageRow label="환경활동" value={activity} href={`${base}/activity`} />
      </ManageSection>
      <ManageDivider />
      <ManageSection title="모임장">
        {/* 넘길 사람은 멤버 화면의 줄 ⋯ 에서 고른다 */}
        <ManageRow label="모임장 넘기기" href={`${base}/members`} />
        <ManageRow label="모임 닫기" danger onClick={() => setConfirm(true)} />
      </ManageSection>
      {/* DB 트리거 profiles_before_delete: 가입 순(joined_at)으로 첫 멤버에게 넘기고, 없으면 모임을 지운다(mj 결정 D24) */}
      <ManageNote>회원 탈퇴하면 가장 먼저 가입한 멤버에게 모임장이 넘어가요. 다른 멤버가 없으면 모임이 지워져요</ManageNote>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="모임을 닫을까요?"
        tone="destructive"
        pending={pending}
        confirm={{ label: "모임 닫기", onClick: onClose }}
      />
      {toast && <Toast message={toast} onClose={clearToast} />}
    </main>
  );
}
