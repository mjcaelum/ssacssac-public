"use client";

// Figma Bubble/씨앗 박사 (6014:11041): 씨앗 박사(높이 70, 폭은 포즈 비율) + 흰 말풍선(왼쪽 아래 모서리만 4). 코치마크·완료 안내에 쓴다.
import { useLayoutEffect, useRef, useState } from "react";
import { SeedDoctor } from "./SeedDoctor";
import type { SeedDoctorSituation } from "./seedDoctorPoses";

/** 대사를 한 글자씩 보여 준다. 남은 글자는 투명하게 깔아 말풍선 크기가 변하지 않고 화면 낭독기는 전체를 읽는다 */
// once(저장 키)를 주면 같은 대사는 이 기기에서 처음 한 번만 타이핑하고, 그 뒤로는 바로 다 보여 준다(mj 2026-12-09, 첫 미션 카드 말풍선).
// 이미 본 경우가 대부분이라 once일 때는 전체 글자로 시작하고(서버 렌더와 같은 값이라 hydration 불일치 없음), 처음 보는 대사일 때만 0으로 되돌려 타이핑한다.
// 되돌리기는 layout effect에서 해 브라우저가 전체 글자를 한 번 그린 뒤 지우는 깜빡임이 없게 한다(QA CARE F4).
// 남는 경우: 새로 고침으로 처음 연 페이지는 hydration 전까지 서버 HTML(전체 글자)이 보인다.
// paused(once일 때만 의미 있음, E4 2026-12-09): 환영 패널이 떠 있는 동안. 타이핑을 시작하지 않고 localStorage에도 남기지 않으며
// 글자는 비워 둔다(빈 말풍선, 크기는 투명 글자로 그대로). 패널을 닫아 paused가 풀리면 그때 판단해 한 번 타이핑한다.
// 비워 두는 이유: 다 보이게 두면 패널을 닫는 순간 다 보이던 글이 지워졌다 다시 타이핑되는 깜빡임(F4와 같은 종류)이 생긴다.
// 비워 두면 빈 → 타이핑(처음 보는 대사) 또는 빈 → 전체(이미 본 대사)로 한 방향만 바뀐다. 서버도 같은 값(paused → 빈)으로 그려 hydration 불일치가 없다.
// reduced-motion이면 남은 글자가 보이는 CSS(motion-reduce:opacity-100)라 paused여도 처음부터 다 보인다.
export function Typing({ text, once, paused = false }: { text: string; once?: string; paused?: boolean }) {
  const [n, setN] = useState(once && !paused ? text.length : 0);
  const play = useRef<boolean | null>(null);
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (once) {
      if (paused) return; // 아직 판단하지 않는다(저장도 안 함)
      // 개발 모드는 effect를 두 번 돌리므로, 처음 내린 판단(재생할지)을 ref에 남겨 두 번째에도 같게 한다
      if (play.current === null) {
        try {
          play.current = localStorage.getItem(once) !== text;
          if (play.current) localStorage.setItem(once, text);
        } catch {
          play.current = false; // 저장소를 못 쓰면 매번 재생하지 않고 그냥 보여 준다
        }
      }
      if (!play.current) {
        setN(text.length); // paused로 비워 두고 시작한 경우 바로 다 보이게(이미 다 보이면 그대로)
        return;
      }
      setN(0);
    }
    const id = setInterval(() => setN((v) => (v < text.length ? v + 1 : (clearInterval(id), v))), 30);
    return () => clearInterval(id);
  }, [text, once, paused]);
  return (
    <>
      {text.slice(0, n)}
      <span className="opacity-0 motion-reduce:opacity-100">{text.slice(n)}</span>
    </>
  );
}

// 화면 안에 놓이는 박사 + 꼬리 달린 말풍선(CARE 2026-12-09). 꼬리 모양은 시안 "꼬리" 벡터를 그대로 쓰고 색만 토큰으로(currentColor).
// care = 관리 홈(6059:14195): 박사 높이 80, 흰 말풍선 18/6, 그림자. mission = 첫 미션 카드(6059:14415): 박사 높이 59, 연한 초록 말풍선 16/4.
const SAY = {
  care: {
    wrap: "gap-3.5 pt-1 pl-1",
    imgH: 80,
    bubble: "rounded-[18px] rounded-bl-[6px] bg-bg-default px-4 pt-3 pb-3.5 text-body-2-medium drop-shadow-bubble",
    tail: { cls: "-left-2.5 h-3.5 w-3 text-bg-default", w: 12, h: 14, d: "M12 0V14L0 12C5 9 9 5 12 0Z" },
  },
  mission: {
    wrap: "gap-3",
    imgH: 59,
    bubble: "rounded-2xl rounded-bl-[4px] bg-bg-brand-weak px-3.5 py-[11px] text-label-medium",
    tail: { cls: "-left-2 h-3 w-2.5 text-bg-brand-weak", w: 10, h: 12, d: "M10 0V12H0C4 9 8 5 10 0Z" },
  },
} as const;

// 그림은 상황 이름으로 고른다(seedDoctorPoses.ts). fixedFor = 이 자리에서 바뀔 수 있는 상황들(자리 폭 고정)
export function SeedDoctorSay({
  message,
  variant,
  situation,
  fixedFor,
  typingPaused,
}: {
  message: string;
  variant: keyof typeof SAY;
  situation: SeedDoctorSituation;
  fixedFor?: readonly SeedDoctorSituation[];
  /** mission: 환영 패널이 떠 있는 동안 true(타이핑·저장을 미룸, E4) */
  typingPaused?: boolean;
}) {
  const v = SAY[variant];
  return (
    <div className={`flex items-end ${v.wrap}`}>
      <SeedDoctor situation={situation} height={v.imgH} fixedFor={fixedFor} />
      <p className={`relative min-w-0 flex-1 break-keep text-text-primary ${v.bubble}`}>
        <Typing key={message} text={message} once={variant === "mission" ? "first-mission-bubble" : undefined} paused={typingPaused} />
        <svg aria-hidden width={v.tail.w} height={v.tail.h} viewBox={`0 0 ${v.tail.w} ${v.tail.h}`} className={`absolute bottom-0 ${v.tail.cls}`}>
          <path d={v.tail.d} fill="currentColor" />
        </svg>
      </p>
    </div>
  );
}

export function SeedDoctorBubble({ message, situation, className = "" }: { message: string; situation: SeedDoctorSituation; className?: string }) {
  return (
    <div className={`flex items-end gap-2 ${className}`}>
      <SeedDoctor situation={situation} height={70} />
      <p className="flex-1 rounded-2xl rounded-bl-[4px] bg-bg-default px-4 py-3 text-body-2-medium break-keep text-text-primary shadow-floating">
        <Typing key={message} text={message} />
      </p>
    </div>
  );
}
