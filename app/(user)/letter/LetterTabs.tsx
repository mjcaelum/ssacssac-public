"use client";
// M-HM-05 싹싹레터 주차 칩 (v1.6 Figma 2482:19554 N주, 2482:19518 0주, 예전 씨앗 가이드). 칩 0주~8주, 0주 = 키우는 환경, 1~8주 = 주차별 글.
// 주차별 큰 그림은 두지 않는다(mj 결정: 사진은 받지 않음. 시안의 회색 사진 자리는 0주의 종류 그림만 채운다).
// 2026-12-08: 초등학교 알림장으로 다시 짰다(시안에 없는 구성). 줄 공책 종이에 씨앗 박사 선생님이 손글씨로 적어 준 모양:
// 머리(알림장 · N주차) → 박사의 인사 → 형광펜 그은 제목 → 운영자가 쓴 글 → 빨간 펜 "숙제" + 네모 칸 목록 → "참 잘했어요" 도장과 박사.
// 운영자가 쓴 글·할 일은 그대로 보인다. 박사의 인사도 운영자가 시즌별로 고친다(LETTER-GREET 2026-12-09):
// 서버가 기본 문구(lib/domain/letter.ts LETTER_GREETING_DEFAULTS)까지 채운 guide.greetings에서 고르기만 한다.
// LETTER-CHECK 2026-12-09: 숙제 줄은 본인만 보는 체크 항목(guide.checks, setLetterCheck). 도장은 체크와 상관없이 늘 보인다.
import { Gaegu } from "next/font/google";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { Chip } from "@/components/ui/Chip";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { PlantThumb } from "@/components/user/PlantThumb";
import { SeedDoctor } from "@/components/user/SeedDoctor";
import { Typing } from "@/components/user/SeedDoctorBubble";
import { SEASON_WEEKS } from "@/lib/domain/constants";
import { setLetterCheck } from "@/lib/server/actions/letter";
import type { LetterData as GuideData } from "@/types/contracts";

// 손글씨 글꼴은 이 화면에서만 쓴다
const gaegu = Gaegu({ weight: ["400", "700"], subsets: ["latin"], display: "swap" });

// 공책 색(이 화면에서만 쓰는 장식 색이라 토큰으로 두지 않는다)
const PAPER = "#fffdf6"; // 종이
const PAPER_EDGE = "#eadfc8"; // 종이 테두리
const RULE = "#d3e2f1"; // 가로줄(연한 파랑)
const MARGIN = "#f2b3b0"; // 왼쪽 세로줄·머리 아래 줄(연한 빨강)
const RED_PEN = "#e2574c"; // 빨간 펜·도장
const MARKER = "#ffe889"; // 형광펜

// 한 줄 높이. 공책 안의 글·빈 줄·그림 칸은 모두 이 높이의 배수여야 글씨가 줄 위에 얹힌다
const LINE = 32;
const ruled = {
  backgroundImage: `linear-gradient(to bottom, transparent ${LINE - 1}px, ${RULE} ${LINE - 1}px)`,
  backgroundSize: `100% ${LINE}px`,
  backgroundPositionY: "-4px", // 줄이 글자 바로 아래에 오게 올린다
};

/** 줄 공책 한 장. 머리(알림장 · N주차) 아래로 줄 친 본문 */
function Notebook({ week, children }: { week: number; children: ReactNode }) {
  return (
    <div className={`${gaegu.className} relative overflow-hidden rounded-card border shadow-floating`} style={{ backgroundColor: PAPER, borderColor: PAPER_EDGE }}>
      <span aria-hidden className="absolute inset-y-0 left-9 w-px" style={{ backgroundColor: MARGIN }} />
      <div className="flex items-end justify-between border-b-2 py-3 pr-4 pl-12" style={{ borderColor: MARGIN }}>
        <span className="text-[28px] leading-8 font-bold text-text-primary">알림장</span>
        <span className="text-[18px] leading-8 text-text-secondary">{week}주차 · 씨앗 박사 선생님</span>
      </div>
      <div className="pr-4 pb-8 pl-12 text-[20px] leading-8 break-keep text-text-primary" style={ruled}>
        {children}
      </div>
    </div>
  );
}

/** 형광펜을 그은 제목 한 줄 */
function Marked({ children }: { children: ReactNode }) {
  return (
    <h2 className="font-bold">
      <span className="box-decoration-clone px-1" style={{ backgroundImage: `linear-gradient(transparent 52%, ${MARKER} 52%, ${MARKER} 92%, transparent 92%)` }}>
        {children}
      </span>
    </h2>
  );
}

const BlankLine = () => <div aria-hidden className="h-8" />;

/** 공책 맨 아래: "참 잘했어요" 도장 + 씨앗 박사 */
function Stamp() {
  return (
    <div className="flex h-24 items-end justify-end gap-3">
      <span
        className="mb-1 flex size-[68px] -rotate-12 flex-col items-center justify-center rounded-full border-[3px] text-[17px] leading-[18px] font-bold opacity-85"
        style={{ borderColor: RED_PEN, color: RED_PEN }}
      >
        <span>참</span>
        <span>잘했어요</span>
      </span>
      <SeedDoctor situation="letterStamp" height={70} />
    </div>
  );
}

/**
 * 숙제 한 줄(LETTER-CHECK). 진짜 체크박스(숨긴 input)를 줄 전체 label로 감싸 네모 칸·글 어디를 눌러도, 키보드(스페이스)로도 바뀐다.
 * 체크되면 네모 칸 안에 빨간 펜으로 그은 체크(획이 그어지는 180ms, reduced-motion이면 바로). 글자는 긋거나 흐리지 않는다(알림장 느낌·읽기 쉬움).
 * 누르는 영역(QA CARE F16): 줄 전체(가로 전체 폭 × 한 줄 32)를 겹침 없이 label로. 숙제 줄은 공책 줄(LINE 32) 간격으로 붙어 있어
 * 줄마다 44px를 주면 이웃 줄과 겹쳐(예전 -my-1.5 py-1.5) 줄 아래쪽을 누르면 다음 줄이 체크됐다. 가로로 넓은 줄이라 32px로도 누르기 쉽다(WCAG 2.5.8 24px 이상).
 */
function TodoCheck({ label, index, checked, onToggle }: { label: string; index: number; checked: boolean; onToggle: (next: boolean) => void }) {
  return (
    <label className="relative flex cursor-pointer items-start gap-2 select-none">
      <input type="checkbox" aria-label={label} checked={checked} onChange={(e) => onToggle(e.currentTarget.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative mt-[7px] size-[18px] shrink-0 rounded-[3px] border-2 border-text-secondary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-text-primary"
      >
        <svg viewBox="0 0 18 18" fill="none" className="absolute -inset-0.5 size-[18px] overflow-visible">
          {/* 손으로 그은 체크: 짧게 내려갔다가 길게 올려 긋는 획. pathLength 1로 두고 dashoffset 1 → 0이면 획이 그어진다.
              QA CARE F15: 대시 "1 1"이면 offset 1일 때 경로 끝에 길이 0 대시가 생겨 둥근 끝(round cap)이 빨간 점으로 보였다.
              간격을 경로보다 길게("1 2") 하고, 체크 안 됨이면 획을 아예 숨긴다(opacity 0, 끌 때는 전환 없이 바로) */}
          <path
            d="M3.2 9.6 C4.6 10.6 6 12.2 7.2 14.4 C9.4 9.6 12 6.2 15.4 3.2"
            pathLength={1}
            stroke={RED_PEN}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1 2"
            style={{ strokeDashoffset: checked ? 0 : 1, opacity: checked ? 1 : 0 }}
            className={checked ? "transition-[stroke-dashoffset] duration-[180ms] ease-out motion-reduce:transition-none" : undefined}
          />
        </svg>
      </span>
      <span>
        {index + 1}. {label}
      </span>
    </label>
  );
}

function temp(env: GuideData["environment"]) {
  const range = env.tempMin != null && env.tempMax != null ? `${env.tempMin}~${env.tempMax}°C` : null;
  const winter = env.winterMin != null ? `겨울 ${env.winterMin}°C 이상` : null;
  return [range, winter].filter(Boolean).join(" · ") || "-";
}

export function LetterTabs({ guide, initialWeek }: { guide: GuideData; initialWeek: number }) {
  const [week, setWeek] = useState(initialWeek);
  const router = useRouter();
  // 숙제 체크(LETTER-CHECK): 누르면 바로 뒤집고(useOptimistic) 서버에 저장. 서버 동작은 순서대로 처리되고 끝에 /letter를 다시 그리므로
  // 연타해도 마지막으로 보낸 값이 서버와 화면에 남는다. 실패하면 transition이 끝날 때 서버 값(guide.checks)으로 돌아간다.
  // 주차 칩을 바꿔도 checks는 8주 전체라 각 주차 체크가 그대로다.
  const [checks, flip] = useOptimistic(guide.checks, (cur, a: { week: number; i: number; checked: boolean }) =>
    cur.map((row, w) => (w === a.week - 1 ? row.map((c, j) => (j === a.i ? a.checked : c)) : row)),
  );
  const [, startTransition] = useTransition();
  const [toast, setToast, clearToast] = useToastState<string>();
  const toggle = (w: number, i: number, next: boolean) => {
    startTransition(async () => {
      flip({ week: w, i, checked: next });
      try {
        const res = await setLetterCheck(w, i, next);
        if (res.ok) return;
        setToast(res.message);
        // 그 사이 운영자가 숙제를 고쳤다(체크가 지워졌거나 줄이 줄었음): 새 숙제·체크를 다시 읽는다
        if (res.code === "INVALID_INPUT") router.refresh();
      } catch {
        setToast("저장하지 못했어요. 다시 눌러 주세요");
      }
    });
  };
  const tabs = useRef<HTMLDivElement>(null);
  // 처음 연 주차(예: 6주)가 화면 밖이면 보이게 넘긴다
  useEffect(() => {
    tabs.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }, []);
  const env = guide.environment;
  const current = guide.weeks.find((w) => w.week === week);
  const empty = current && !current.title && !current.body && current.todos.length === 0;
  const { greetings } = guide;
  const greeting = week === 0 ? greetings.env : empty || !current ? greetings.empty : greetings.weeks[week - 1];

  return (
    <>
      <div ref={tabs} role="tablist" aria-label="주차" className="flex gap-2 overflow-x-auto px-gutter pt-1 pb-5 [scrollbar-width:none]">
        {Array.from({ length: SEASON_WEEKS + 1 }, (_, n) => n).map((n) => (
          <Chip key={n} role="tab" aria-selected={n === week} aria-pressed={undefined} selected={n === week} onClick={() => setWeek(n)}>
            {n}주
          </Chip>
        ))}
      </div>

      <section role="tabpanel" aria-label={`${week}주`} className="px-gutter-card pb-10">
        <Notebook week={week}>
          {/* 인사는 운영자가 80자까지 쓴다(한 줄 입력, 줄바꿈 없음). 여러 줄이 돼도 줄 높이(LINE)대로 공책 줄에 얹히고,
              띄어쓰기 없이 긴 낱말은 break-keep이라도 칸 안에서 끊는다(wrap-anywhere) */}
          <p className="wrap-anywhere">
            {/* 주차를 바꿀 때마다 다시 타이핑(인사가 같은 주차끼리도, QA CARE F6) */}
            <Typing key={`${week}-${greeting}`} text={greeting} />
          </p>
          {week === 0 ? (
            <>
              <BlankLine />
              <Marked>키우는 환경</Marked>
              {env.imageUrl && (
                // 공책에 붙인 사진: 흰 테두리, 살짝 기울임. 칸 높이는 7줄
                <div className="flex h-56 items-center justify-center">
                  <PlantThumb src={env.imageUrl} className="h-48 w-[86%] -rotate-1 rounded-sm border-4 border-bg-default bg-bg-placeholder shadow-floating" />
                </div>
              )}
              <ul>
                <li>· 햇빛: {env.sunlight ?? "-"}</li>
                <li>· 흙: {env.soil ?? "-"}</li>
                <li>· 적정 기온: {temp(env)}</li>
              </ul>
              <Stamp />
            </>
          ) : empty || !current ? (
            <BlankLine />
          ) : (
            <>
              <BlankLine />
              <Marked>{current.title}</Marked>
              {/* 운영자가 줄을 바꿔 쓴 문단마다 한 문단 */}
              {current.body
                .split(/\n+/)
                .map((para) => para.trim())
                .filter(Boolean)
                .map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              {current.todos.length > 0 && (
                <>
                  <BlankLine />
                  <h3 className="font-bold" style={{ color: RED_PEN }}>
                    숙제
                  </h3>
                  {/* key={week}: 주차를 바꾸면 목록을 새로 그려 체크 획이 다시 그어지지 않게 한다.
                      줄마다 누르는 영역은 그 줄 32px 그대로(겹침 없음, QA CARE F16) */}
                  <ol key={week} className="flex flex-col">
                    {current.todos.map((todo, i) => (
                      // 같은 문구가 두 줄일 수 있어 순서로 key(목록은 운영자 입력 그대로라 순서가 바뀌지 않는다, QA CARE F8)
                      <li key={i}>
                        <TodoCheck label={todo} index={i} checked={checks[week - 1]?.[i] ?? false} onToggle={(next) => toggle(week, i, next)} />
                      </li>
                    ))}
                  </ol>
                </>
              )}
              <Stamp />
            </>
          )}
        </Notebook>
      </section>
      {toast && <Toast key={toast} message={toast} onClose={clearToast} />}
    </>
  );
}
