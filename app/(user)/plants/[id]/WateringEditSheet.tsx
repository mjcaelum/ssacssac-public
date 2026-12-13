"use client";
// M-MG-02 물 주기 수정 달력 시트 (v1.6 Figma 2482:20341). 물 준 날은 초록으로 켜져 있고 눌러서 켜고 끈다(오늘 이후는 막음).
// 이전 달로만 넘긴다. 마지막으로 바꾼 날과 바뀐 다음 물 줄 날을 아래 한 줄로 알려 준다. 저장하면 add/remove를 한 번에 넘긴다(확인 팝업 없음, V1).
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { monthDayKo, WEEKDAYS } from "@/components/user/format";
import { nextWateringDate } from "@/lib/domain/watering";
const pad = (n: number) => String(n).padStart(2, "0");

function shiftMonth(month: string, by: number): string {
  const d = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5, 7) - 1 + by, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

type Props = {
  wateredDates: string[];
  intervalDays: number;
  today: string;
  onClose: () => void;
  onSave: (change: { add: string[]; remove: string[] }) => void;
};

export function WateringEditSheet({ wateredDates, intervalDays, today, onClose, onSave }: Props) {
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [on, setOn] = useState(() => new Set(wateredDates));
  const [last, setLast] = useState<{ date: string; added: boolean } | null>(null);

  const year = +month.slice(0, 4);
  const mon = +month.slice(5, 7);
  const lead = new Date(Date.UTC(year, mon - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate();
  const cells = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${month}-${pad(i + 1)}`)];

  const before = new Set(wateredDates);
  const add = [...on].filter((d) => !before.has(d));
  const remove = wateredDates.filter((d) => !on.has(d));
  const latest = [...on].sort().at(-1) ?? null;
  const next = nextWateringDate(latest, intervalDays, null, today);

  const toggle = (date: string) => {
    const s = new Set(on);
    const added = !s.has(date);
    if (added) s.add(date);
    else s.delete(date);
    setOn(s);
    setLast({ date, added });
  };

  return (
    <Sheet open onClose={onClose} title="물 주기 수정">
      <div className="flex flex-col gap-4 px-gutter pb-5">
        <div className="flex items-center justify-center gap-4">
          <button type="button" aria-label="이전 달" className="px-2 text-title-3 text-icon-default" onClick={() => setMonth(shiftMonth(month, -1))}>
            ‹
          </button>
          <p className="text-body-1-bold text-text-primary" aria-live="polite">
            {year}년 {mon}월
          </p>
          <button
            type="button"
            aria-label="다음 달"
            disabled={month >= thisMonth}
            className="px-2 text-title-3 text-icon-default disabled:text-text-disabled"
            onClick={() => setMonth(shiftMonth(month, 1))}
          >
            ›
          </button>
        </div>
        <div className="grid grid-cols-7 gap-y-1.5" role="group" aria-label={`${year}년 ${mon}월 물 준 날`}>
          {WEEKDAYS.map((w) => (
            <span key={w} className="flex h-7 items-center justify-center text-caption-1-medium text-text-tertiary">
              {w}
            </span>
          ))}
          {cells.map((date, i) => {
            if (!date) return <span key={`blank-${i}`} />;
            const watered = on.has(date);
            const future = date > today;
            return (
              <button
                key={date}
                type="button"
                disabled={future}
                aria-pressed={watered}
                aria-label={`${monthDayKo(date)}${date === today ? ", 오늘" : ""}`}
                onClick={() => toggle(date)}
                className="flex h-10 items-center justify-center"
              >
                <span
                  className={`flex size-9 items-center justify-center rounded-full text-body-2-medium ${
                    watered
                      ? "bg-bg-brand font-bold text-text-on-brand"
                      : future
                        ? "text-text-disabled"
                        : "border border-border-default text-text-primary"
                  }`}
                >
                  {+date.slice(8)}
                </span>
              </button>
            );
          })}
        </div>
        {last && (
          <p className="rounded-md bg-bg-brand-weak px-3.5 py-2.5 text-caption-1-medium text-text-brand" aria-live="polite">
            {monthDayKo(last.date)}을 {last.added ? "추가했어요" : "뺐어요"} · 다음 물 줄 날이 {+next.slice(8)}일로 바뀌어요
          </p>
        )}
        <div className="flex gap-2">
          <Button variant="neutral" className="flex-1" onClick={onClose}>
            취소
          </Button>
          <Button className="flex-1" disabled={add.length === 0 && remove.length === 0} onClick={() => onSave({ add, remove })}>
            저장
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
