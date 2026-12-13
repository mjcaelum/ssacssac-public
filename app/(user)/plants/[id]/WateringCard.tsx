"use client";
// M-MG-02 물 주기 카드 (v1.6 Figma 2482:20257 "물 주기 시안 B (주간)"): 제목 + "수정하기 ›", 가로 스크롤 날짜 줄(물 준 날 초록, 오늘 점선,
// 다음 물 줄 날 옅은 초록). 맨 오른쪽 = max(다음 물 줄 날, 오늘), 왼쪽으로 넘기면 과거가 4주씩 더 붙는다(mj 요청 2026-11-29, 시안은 7칸 고정).
// 한 화면 7칸. dir="rtl"이라 첫 그림부터 오른쪽 끝이 보이고, 왼쪽에 칸을 붙여도 보던 위치가 그대로다.
// 달이 바뀌는 자리(말일과 1일 사이)에 요일 줄 높이로 "11월" 칸을 둔다(1월은 아래에 해도, mj 요청 2026-11-30. 맨 오른쪽 끝 칸은 같은 달이 두 번 보여 2026-12-08에 뺌). 동작으로 끝 날짜가 바뀌면 맨 오른쪽으로 되돌린다.
// 다음 물 줄 날 상자(물뿌리개 그림), 물 줬어요 / 아직 축축해요(물 줄 날만, 성공하면 "내일 다시 알려 드릴게요" 토스트 2482:23924).
// "수정하기"는 물 주기 수정 달력 시트(2482:20341). 동작은 누르는 즉시 화면에 반영(useOptimistic)하고 실패하면 되돌리고 오류 문구.
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Fragment, useLayoutEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { IconChevronRight } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { weekdayOf } from "@/components/user/format";
import { moreLinkClass } from "@/components/user/moreLink";
import { dueLabel } from "@/components/user/plantText";
import { wateringDaySize } from "@/components/user/sizes";
import { saveWateringDays, snoozeWatering, waterPlant } from "@/lib/server/actions/plants";
import { notifyMissionDone } from "@/components/user/firstMission";
import type { MissionId, Watering } from "@/types/contracts";
import { predict, type Act } from "./predict";
import { WateringEditSheet } from "./WateringEditSheet";
import { wateringStrip } from "./wateringStrip";

const PAGE_DAYS = 28; // 처음 그리는 칸 수이자 왼쪽 끝에 다가가면 더 붙이는 칸 수

/** 달 이름 칸: 요일 줄 높이에 "11월", 1월은 아래(날짜 줄 높이)에 해도 쓴다. 달은 1일 칸의 sr-only가 읽으므로 낭독기에는 숨긴다 */
function MonthMark({ date }: { date: string }) {
  return (
    <li aria-hidden dir="ltr" className="flex shrink-0 flex-col items-center gap-2 px-1 text-caption-1-medium text-text-tertiary">
      <span>{+date.slice(5, 7)}월</span>
      {date.slice(5, 7) === "01" && <span className="flex h-[34px] items-center">{date.slice(0, 4)}</span>}
    </li>
  );
}

export function WateringCard({ plantId, watering, today }: { plantId: string; watering: Watering; today: string }) {
  const [view, apply] = useOptimistic(watering, (s: Watering, act: Act) => predict(s, act, today));
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();
  const [count, setCount] = useState(PAGE_DAYS);
  const days = useMemo(() => wateringStrip(view, today, count), [view, today, count]);
  const strip = useRef<HTMLOListElement>(null);
  const frame = useRef(0);
  const end = days[0].date;

  // 동작으로 끝 날짜가 바뀌면 맨 오른쪽으로 되돌린다(QA F2). 그리기 전에 옮겨 밀린 화면이 보이지 않게 layout effect
  useLayoutEffect(() => {
    strip.current?.scrollTo({ left: 0 });
  }, [end]);

  const onScroll = () => {
    if (frame.current) return; // 한 프레임에 한 번만 계산
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const el = strip.current;
      if (!el) return;
      const scrolled = Math.abs(el.scrollLeft); // rtl scrollLeft는 0(오른쪽 끝)에서 음수로 간다
      // 왼쪽 끝까지 한 화면 남으면 더 붙인다(같은 프레임에 두 번 불려도 같은 값이라 한 번만 붙는다)
      if (el.scrollWidth - el.clientWidth - scrolled < el.clientWidth) setCount(count + PAGE_DAYS);
    });
  };

  const run = (
    act: Act,
    call: () => Promise<{ ok: boolean; code?: string; message?: string; missionDone?: MissionId }>,
    done?: string,
  ) => {
    if (pending) return;
    startTransition(async () => {
      apply(act);
      const result = await call(); // 성공하면 서버가 이 화면을 다시 그려 준다(revalidatePath)
      setToast(result.ok ? (done ?? null) : (result.message ?? null));
      if (result.ok) notifyMissionDone(result.missionDone);
      // 다른 창·기기에서 먼저 물 줬으면 되돌린 화면이 사실과 다르다. 서버 값을 다시 읽는다(QA CARE F2)
      else if (result.code === "ALREADY_WATERED_TODAY") router.refresh();
    });
  };

  const noLogs = view.wateredDates.length === 0;

  return (
    <section aria-label="물 주기" className="flex flex-col gap-4 rounded-card bg-bg-default p-5">
      <div className="flex items-center">
        <h2 className="flex-1 text-title-3 text-text-primary">물 주기</h2>
        <button
          type="button"
          aria-haspopup="dialog"
          disabled={pending}
          onClick={() => setEditing(true)}
          className={moreLinkClass}
        >
          수정하기
          <IconChevronRight className="size-3.5" />
        </button>
      </div>

      {/* rtl: 스크롤 원점이 오른쪽이라 SSR 첫 그림부터 끝 날짜가 보이고, 왼쪽(배열 끝)에 칸을 붙여도 scrollLeft 보정이 필요 없다 */}
      <ol
        dir="rtl"
        tabIndex={0}
        aria-label="물 준 날"
        ref={strip}
        onScroll={onScroll}
        className="flex overflow-x-auto overscroll-x-contain rounded-sm [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-border-brand [&::-webkit-scrollbar]:hidden"
      >
        {days.map((d) => (
          <Fragment key={d.date}>
          <li dir="ltr" className="flex shrink-0 basis-[calc(100%/7)] flex-col items-center gap-2">
            <span className={`text-caption-1-medium ${d.isToday ? "font-bold text-text-brand" : "text-text-tertiary"}`}>
              {weekdayOf(d.date)}
            </span>
            {/* 일반 span의 aria-label은 낭독기가 무시하기도 해서 숫자는 숨기고 같은 문구를 sr-only로(QA F3) */}
            <span className="sr-only">
              {`${d.date.endsWith("-01") ? `${+d.date.slice(5, 7)}월 ` : ""}${+d.date.slice(8)}일${d.watered ? ", 물 줌" : ""}${d.isToday ? ", 오늘" : ""}${d.isNext ? ", 다음 물 줄 날" : ""}`}
            </span>
            <span
              aria-hidden
              className={`flex ${wateringDaySize} items-center justify-center rounded-full text-body-2-medium ${
                d.watered
                  ? "bg-bg-brand font-bold text-text-on-brand"
                  : d.isToday
                    ? "border-[1.5px] border-dashed border-border-brand font-bold text-text-brand"
                    : d.isNext
                      ? "bg-bg-brand-weak font-bold text-text-brand"
                      : "text-text-primary"
              }`}
            >
              {+d.date.slice(8)}
            </span>
          </li>
          {/* rtl이라 1일 다음(화면에서는 왼쪽)에 두면 말일과 1일 사이에 온다 */}
          {d.date.endsWith("-01") && <MonthMark date={d.date} />}
          </Fragment>
        ))}
      </ol>

      <div className="flex items-center gap-3 rounded-thumb bg-bg-subtle px-3.5 py-3" aria-live="polite">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-caption-1-medium text-text-secondary">다음 물 줄 날</p>
          <p className="flex items-center gap-1.5">
            <span className={`text-body-1-bold ${view.isDue ? "text-text-brand" : "text-text-primary"}`}>
              {noLogs && view.isDue ? "오늘 물을 주세요" : dueLabel(view.nextWateringDate, today)}
            </span>
            <span className="text-caption-1-regular text-text-tertiary">보통 {view.intervalDays}일마다</span>
          </p>
        </div>
        <Image src="/assets/illustration/watering-can.png" alt="" width={51} height={38} className="shrink-0" />
      </div>

      <div className="flex gap-2">
        <Button
          size="m"
          variant={view.isDue ? "primary" : "neutral"}
          className={`flex-1 ${view.isDue ? "bg-button-water-today" : ""}`}
          disabled={view.wateredToday || pending}
          aria-busy={pending}
          onClick={() => run({ kind: "water" }, () => waterPlant(plantId))}
          data-coach={view.wateredToday ? undefined : "water"}
        >
          물 줬어요
        </Button>
        {view.isDue && (
          <Button
            size="m"
            variant="neutral"
            className="flex-1"
            disabled={pending}
            onClick={() => run({ kind: "snooze" }, () => snoozeWatering(plantId), "내일 다시 알려 드릴게요")}
          >
            아직 축축해요
          </Button>
        )}
      </div>

      {editing && (
        <WateringEditSheet
          wateredDates={view.wateredDates}
          intervalDays={view.intervalDays}
          today={today}
          onClose={() => setEditing(false)}
          onSave={(change) => {
            setEditing(false);
            run({ kind: "save", ...change }, () => saveWateringDays(plantId, change));
          }}
        />
      )}
      {toast && <Toast message={toast} onClose={clearToast} />}
    </section>
  );
}
