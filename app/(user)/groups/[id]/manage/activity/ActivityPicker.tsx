"use client";
// 환경활동 고르기 본문: 줄(사진 52 · 이름 · 📅 "11.30(토) · 마포구 성미산" · 동그라미), 고른 줄은 연한 초록 + 초록 이름 + 채운 원.
// 맨 아래 "모임에 보여 주지 않기"(= null). 지금 값과 같으면 버튼이 흐리다. 저장하면 관리 화면으로.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconCalendar } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { monthDot, weekdayOf } from "@/components/user/format";
import { ManageNote } from "@/components/user/ManageList";
import { RETRY_TEXT } from "@/components/user/uiText";
import { setGroupActivity } from "@/lib/server/actions/group-manage";
import type { ActivityCard } from "@/types/contracts";

/** "11.30(토) · 마포구 성미산". 상시 활동(날짜 없음)은 "상시" (Claude 결정) */
function subline(a: ActivityCard) {
  const d = a.startsOn;
  const date = d ? `${monthDot(d)}(${weekdayOf(d)})` : "상시";
  return [date, a.place].filter(Boolean).join(" · ");
}

function Radio({ on }: { on: boolean }) {
  return <span aria-hidden className={`size-[22px] shrink-0 rounded-full ${on ? "bg-bg-brand" : "border-2 border-border-default"}`} />;
}

export function ActivityPicker({ id, activities, current }: { id: string; activities: ActivityCard[]; current: string | null }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(current);
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();

  const save = async () => {
    setPending(true);
    const r = await setGroupActivity(id, selected).catch(() => null);
    if (r?.ok) return router.replace(`/groups/${id}/manage`);
    setPending(false);
    setToast(r?.message ?? RETRY_TEXT);
  };

  return (
    <>
      <main className="flex flex-1 flex-col pt-2">
        <div className="pb-3">
          <ManageNote>서비스 관리자가 올린 활동 중 하나를 모임에 보여 줘요</ManageNote>
        </div>
        <div role="radiogroup" aria-label="환경활동" className="flex flex-col">
          {activities.map((a) => {
            const on = selected === a.id;
            return (
              <button
                key={a.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setSelected(a.id)}
                className={`flex items-center gap-3 px-gutter py-3.5 text-left ${on ? "bg-bg-brand-weak" : ""}`}
              >
                <span className="size-[52px] shrink-0 overflow-hidden rounded-md bg-border-default">
                  {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
                  {a.imageUrl && <img src={a.imageUrl} alt="" className="size-full object-cover" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className={`truncate text-body-1-bold ${on ? "text-text-brand" : "text-text-primary"}`}>{a.title}</span>
                  <span className="flex items-center gap-1 text-caption-1-regular text-text-tertiary">
                    <IconCalendar className="size-3.5 shrink-0" />
                    <span className="truncate">{subline(a)}</span>
                  </span>
                </span>
                <Radio on={on} />
              </button>
            );
          })}
          {activities.length === 0 && (
            <p className="px-gutter py-8 text-center text-label-regular text-text-tertiary">지금 모집 중인 활동이 없어요</p>
          )}
          <button
            type="button"
            role="radio"
            aria-checked={selected === null}
            onClick={() => setSelected(null)}
            className={`flex h-[52px] items-center gap-3 px-gutter text-left ${selected === null ? "bg-bg-brand-weak" : ""}`}
          >
            <span className={`flex-1 text-body-1-medium ${selected === null ? "text-text-brand" : "text-text-primary"}`}>모임에 보여 주지 않기</span>
            <Radio on={selected === null} />
          </button>
        </div>
      </main>
      <div className="sticky bottom-0 bg-bg-default px-gutter pt-2 pb-[max(8px,env(safe-area-inset-bottom))]">
        <Button className="w-full" disabled={selected === current || pending} aria-busy={pending} onClick={save}>
          {pending ? "저장하는 중이에요" : selected === null ? "보여 주지 않기" : "이 활동 보여 주기"}
        </Button>
      </div>
      {/* --toast-bottom = 위 버튼 줄 높이(위 8 + 버튼 56 + 아래 8) + 간격. 버튼 줄을 바꾸면 같이 바꾼다 */}
      {toast && (
        <div className="contents [--toast-bottom:calc(8px+56px+8px+var(--toast-gap))]">
          <Toast message={toast} onClose={clearToast} />
        </div>
      )}
    </>
  );
}
