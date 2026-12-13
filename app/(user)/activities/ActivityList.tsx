"use client";
// M-C-03 활동 줄: 이미지 52 · 이름 · 📅 날짜 · 👤 신청 수/정원(정원 없으면 "N명") · 오른쪽 꺾쇠(예전 "신청" 버튼, mj 요청 2026-12-11).
// 줄을 누르면 → 신청 링크 새 창 → 돌아오면 "신청하셨나요?" 팝업(useActivityApply). 이미 신청한 활동은 꺾쇠 앞에 회색 "신청했어요"를 보이고 링크만 연다.
// 마감 탭도 꺾쇠만 보이고(탭 이름이 마감을 알린다), 누르면 링크만 연다.
import { IconCalendar, IconChevronRight, IconImage, IconPerson } from "@/components/icons";
import { useState } from "react";
import { dotDate } from "@/components/user/format";
import { openExternal } from "@/components/user/openExternal";
import { activityThumbSize } from "@/components/user/sizes";
import { useActivityApply } from "@/components/user/useActivityApply";
import type { ActivityCard } from "@/types/contracts";

export function ActivityList({ cards: initial, groupId }: { cards: ActivityCard[]; groupId: string | null }) {
  const [cards, setCards] = useState(initial);
  const { apply, dialog } = useActivityApply((card) => setCards((prev) => prev.map((c) => (c.id === card.id ? card : c))));

  return (
    <>
      {cards.length === 0 && <p className="py-20 text-center text-label-regular text-text-tertiary">지금 보여 줄 환경활동이 없어요</p>}
      <ul className="flex flex-col px-gutter-card pt-3">
        {cards.map((c) => {
          const open = c.isOpen;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => (open ? apply(c, groupId) : void openExternal(c.applyUrl))}
                className="flex w-full items-center gap-3 py-3 text-left"
              >
                <span className={`flex ${activityThumbSize} shrink-0 items-center justify-center overflow-hidden rounded-lg bg-bg-subtle`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
                  {c.imageUrl ? <img src={c.imageUrl} alt="" className="size-full object-cover" /> : <IconImage className="size-6 text-icon-default" />}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-body-1-bold text-text-primary">{c.title}</span>
                  <span className="flex items-center gap-3 text-caption-1-regular text-text-tertiary">
                    <span className="flex items-center gap-1">
                      <IconCalendar className="size-3.5" />
                      {dotDate(c.startsOn)}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconPerson className="size-3.5" />
                      {c.capacity ? `${c.appliedCount}/${c.capacity}` : `${c.appliedCount}명`}
                    </span>
                  </span>
                </span>
                {/* 오른쪽 끝은 버튼 대신 꺾쇠(mj 요청 2026-12-11). 이미 신청한 활동만 꺾쇠 앞에 회색 "신청했어요" */}
                <span className="flex shrink-0 items-center gap-1 text-caption-1-medium text-text-tertiary">
                  {open && c.appliedByMe && "신청했어요"}
                  <IconChevronRight className="size-5 text-icon-default" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {dialog}
    </>
  );
}
