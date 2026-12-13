"use client";
// 홈 "싹싹 첫 미션" 카드 (Card/First Mission 6005:9025, Mission/Row 6005:8973, 홈 0~3/4 6006:9184·6014:11471·11885·12031, 접힘 6006:10022).
// 홈 본문 맨 위(내 식물 위, 피드백 반영 홈에서 확성기 배너가 없어짐). 헤더 = "싹싹 첫 미션 n/4" + 화살표(CARE 2026-12-09 6059:14334·14397,
// 헤더 박사·부제 줄 삭제), 펼치면 헤더 아래 씨앗 박사 말풍선(missionBubble, 접힘엔 박사 없음). 보이는 조건은 !hidden 하나(리더 결정: 축하 "좋아요"가 hidden까지 켠다).
// 헤더를 누르면 접고 펼친다(서버에 저장, 높이·화살표 전환은 FM-ANIM 2026-12-09). Todo 행 → 해당 화면 + 코치마크, Done 행은 누를 수 없다. "나중에 할게요" → hidden + 토스트.
// 환영(6006:8990): welcomeSeen이 아니면 1회, 카드를 비추고 씨앗 박사 패널. 축하(6006:10195): 4개 완료 && !celebrated이면 1회.
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { IconChevronDown, IconChevronRight } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useModalDialog } from "@/components/ui/useModalDialog";
import { setFirstMission } from "@/lib/server/actions/mission";
import type { FirstMissionPatch, FirstMissionState, PlantCard } from "@/types/contracts";
import { boxOf, Spotlight } from "./Coachmark";
import { MISSIONS, missionBubble, missionHref, startFromCard } from "./firstMission";
import { SeedDoctor } from "./SeedDoctor";
import type { SeedDoctorSituation } from "./seedDoctorPoses";
import { SeedDoctorSay, Typing } from "./SeedDoctorBubble";

export function FirstMissionCard({ state, plants }: { state: FirstMissionState; plants: PlantCard[] }) {
  // 저장은 기다리지 않고 화면부터 바꾼다(실패해도 다음에 홈을 열면 서버 값으로 돌아온다)
  const [local, setLocal] = useState<FirstMissionPatch>({});
  const [toast, setToast] = useState(false);
  const clearToast = useCallback(() => setToast(false), []);
  const s = { ...state, ...local };
  const save = (patch: FirstMissionPatch) => {
    setLocal((l) => ({ ...l, ...patch }));
    void setFirstMission(patch).catch(() => null);
  };
  const card = useRef<HTMLElement>(null);
  const title = useRef<HTMLSpanElement>(null);

  const doneCount = MISSIONS.filter((m) => s.completed[m.id]).length;
  const panel = !s.welcomeSeen
    ? { title: "반가워요, 씨앗 박사예요!", body: "위 미션 네 개를 하나씩 해 보면 싹싹을 다 알게 될 거예요. 순서는 자유예요.", patch: { welcomeSeen: true }, spot: "title" as const, doctor: "missionWelcome" as const }
    : doneCount === MISSIONS.length && !s.celebrated
      ? { title: "미션을 모두 마쳤어요!", body: "이제 싹싹을 마음껏 즐겨 주세요. 궁금한 게 생기면 언제든 둘러보세요.", patch: { celebrated: true, hidden: true }, spot: "card" as const, doctor: "missionCelebrate" as const }
      : null;

  // 패널이 떠 있는 동안은 카드를 펼쳐 보여 준다
  const collapsed = s.collapsed && !panel;
  // 한 번이라도 펼쳐 보였는지. 접힌 동안에도 말풍선은 그려 두지만(높이 전환) 처음 펼칠 때까지 타이핑·저장을 미룬다(예전처럼 펼칠 때 한 번 타이핑).
  // 펼친 뒤에는 다시 접어도 미루지 않는다(미뤘다 풀리면 Typing이 처음부터 다시 타이핑하므로)
  const [opened, setOpened] = useState(!collapsed);
  if (!collapsed && !opened && !s.hidden) setOpened(true);

  if (s.hidden) return toast ? <Toast message="첫 미션은 설정에서 다시 볼 수 있어요" onClose={clearToast} /> : null;

  return (
    <section ref={card} aria-label="싹싹 첫 미션" className="flex flex-col rounded-card bg-bg-default px-5 pt-4 pb-4">
      <button
        type="button"
        aria-expanded={!collapsed}
        onClick={() => save({ collapsed: !collapsed })}
        className="flex items-center gap-3 text-left"
      >
        {/* 접어도 펼쳐도 제목이 같은 자리에 있게 위 여백(16)과 화살표 크기를 고정한다(mj 2026-12-09, 시안은 펼침 20·접힘 16) */}
        {/* 제목 상자는 글자 폭만큼(환영 패널이 이 상자만 비춘다), 화살표는 오른쪽 끝 */}
        <span ref={title} className="flex min-w-0 items-center gap-1.5 text-title-2">
          <span className="text-text-primary">싹싹 첫 미션</span>
          <span className="text-text-brand">
            <span className="sr-only">진행도 </span>
            {doneCount}/{MISSIONS.length}
          </span>
        </span>
        {/* 화살표는 내용 높이와 같은 시간·곡선으로 돈다(펼침 --motion-base, 접힘 --motion-collapse) */}
        <IconChevronDown
          className={`ml-auto size-6 shrink-0 text-text-primary transition-transform ease-(--ease-enter) motion-reduce:transition-none ${collapsed ? "duration-(--motion-collapse)" : "rotate-180 duration-(--motion-base)"}`}
        />
      </button>
      {/* 펼침 내용(FM-ANIM): 늘 그려 두고 .fold가 높이 1fr↔0fr로 펴고 접는다(globals.css). 접힌 동안은 inert로 포커스·낭독기에서 뺀다 */}
      <div className="fold" data-collapsed={collapsed || undefined} inert={collapsed}>
        {/* QA CARE F17: 이 상자가 overflow hidden이라 미션 행(폭 꽉 참)의 focus 링(브라우저 기본 outline, 약 3px) 좌우가 잘렸다.
            좌우로 4px 넓히고(-mx-1) 같은 만큼 안쪽 여백(px-1)을 줘 내용 자리는 그대로, 링은 넓힌 4px 안에 그려진다 */}
        <div className="-mx-1 px-1">
          {/* 헤더와의 간격(20)과 아래 여백(카드 pb-4 + 4 = 20)도 같이 접히게 안쪽에 둔다 */}
          <div className="flex flex-col gap-5 pt-5 pb-1">
            {/* 환영 패널이 떠 있는 동안은 말풍선 타이핑·저장을 미루고 비워 둔다. 패널을 닫으면 그때 한 번 타이핑(E4) */}
            <SeedDoctorSay variant="mission" message={missionBubble(s.completed)} situation="missionCard" typingPaused={!s.welcomeSeen || !opened} />
            <ol>
              {MISSIONS.map((m, i) => {
                if (s.completed[m.id])
                  return (
                    <li key={m.id} className="flex items-center gap-3 py-3">
                      <Image src="/assets/icon3d/check.png" alt="" width={24} height={24} className="shrink-0" />
                      <span className="flex-1 text-body-2-medium text-text-disabled transition-colors duration-(--motion-base)">{m.label}</span>
                      <span className="text-caption-1-medium text-text-tertiary">완료</span>
                    </li>
                  );
                const { href, track } = missionHref(m.id, plants);
                return (
                  <li key={m.id}>
                    <Link href={href} onClick={() => startFromCard(track)} className="flex items-center gap-3 py-3">
                      <span className="flex size-6 shrink-0 items-center justify-center lift-h rounded-full bg-bg-brand-weak text-caption-2-bold text-text-brand">{i + 1}</span>
                      <span className="flex-1 text-body-2-medium text-text-primary">{m.label}</span>
                      <IconChevronRight className="size-5 shrink-0 text-text-primary" />
                    </Link>
                  </li>
                );
              })}
            </ol>
            <button
              type="button"
              onClick={() => {
                save({ hidden: true });
                setToast(true);
              }}
              className="self-center px-2 pt-1 text-caption-1-medium text-text-tertiary"
            >
              나중에 할게요
            </button>
          </div>
        </div>
      </div>
      {panel && <Panel key={panel.title} target={panel.spot === "title" ? title : card} pad={panel.spot === "title" ? 10 : 0} title={panel.title} body={panel.body} doctor={panel.doctor} onDone={() => save(panel.patch)} />}
    </section>
  );
}

/**
 * 환영·축하: target만 비추고 아래에 씨앗 박사 패널(아래에서 40px 올라옴). 좋아요·Esc 모두 본 것으로 저장.
 * 환영은 카드 제목("싹싹 첫 미션 n/4", 화살표 제외)만 pad 10으로(제목엔 모서리가 없어 boxOf 기본 12 + pad = 22px 둥글기), 축하는 카드 전체(mj 2026-12-09)
 */
function Panel({
  target,
  pad,
  title,
  body,
  doctor,
  onDone,
}: {
  target: RefObject<HTMLElement | null>;
  pad: number;
  title: string;
  body: string;
  doctor: SeedDoctorSituation;
  onDone: () => void;
}) {
  const ref = useModalDialog(true);
  const [box, setBox] = useState<ReturnType<typeof boxOf> | null>(null);
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const measure = () => setBox(boxOf(el, pad));
    el.scrollIntoView({ block: "nearest" });
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [target, pad]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="first-mission-panel"
      onClose={onDone}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none bg-transparent p-0 backdrop:bg-transparent"
    >
      {box && <Spotlight box={box} ring={4} />}
      <div className="panel-in fixed inset-x-0 bottom-[max(22px,env(safe-area-inset-bottom))] mx-auto flex max-w-app flex-col items-center px-[22px]">
        <SeedDoctor situation={doctor} height={123} alt="" className="relative z-10 -mb-6" />
        <div className="flex w-full flex-col gap-2 rounded-card bg-bg-default px-5 pt-6 pb-5 shadow-floating">
          <h2 id="first-mission-panel" className="text-title-3 text-text-primary">
            {title}
          </h2>
          <p className="text-body-2-regular break-keep text-text-secondary">
            <Typing text={body} />
          </p>
          <Button variant="primary" size="l" className="mt-3 w-full" data-autofocus onClick={() => ref.current?.close()}>
            좋아요
          </Button>
        </div>
      </div>
    </dialog>
  );
}
