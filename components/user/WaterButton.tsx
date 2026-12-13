"use client";
// 관리 홈 "오늘의 돌봄" 카드의 "물 줬어요"(Card/Today Care 6059:13703, Button M 폭 꽉). 관리 홈 카드에서만 쓴다(식물 상세는 WateringCard).
// 보내기·낙관적 반영·되돌리기는 카드 줄(TodayCare)이 한다. 여기는 모양만:
// 아직 안 줬으면 초록(button-water-today), 줬으면 "물 줬어요 ✓" 연한 초록(6059:14225). 끝난 버튼은 aria-disabled로 두어 연한 초록 모양을 지킨다
// (Button의 disabled 모양은 회색이라).
import { Button } from "@/components/ui/Button";

// plantName: 화면 낭독기용 이름에만 넣는다("{별명} 물 줬어요"). 보이는 글자는 그대로 "물 줬어요".
type Props = { done: boolean; pending?: boolean; onWater: () => void; plantName: string; className?: string };

export function WaterButton({ done, pending = false, onWater, plantName, className = "" }: Props) {
  return (
    <Button
      size="m"
      variant={done ? "secondary" : "primary"}
      className={`${done ? "cursor-default" : "bg-button-water-today"} ${className}`}
      aria-label={`${plantName} 물 줬어요${done ? " (완료)" : ""}`}
      aria-disabled={done || pending}
      aria-busy={pending}
      onClick={() => {
        if (!done && !pending) onWater();
      }}
    >
      물 줬어요
      {done && <span aria-hidden>✓</span>}
    </Button>
  );
}
