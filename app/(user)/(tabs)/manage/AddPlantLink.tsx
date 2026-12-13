"use client";
// 관리 홈 "식물 추가". 10개가 차 있으면 이동하지 않고 PLANT_LIMIT 문구를 띄운다.
import Link from "next/link";
import { useCallback, useState } from "react";
import { Toast } from "@/components/ui/Toast";
import { topBarTextActionStrong } from "@/components/user/TopBarTab";
import { ERROR_MESSAGES } from "@/types/contracts";

/** coach: 식물이 있을 때 첫 미션 코치마크 1의 대상(빈 상태에서는 본문 "식물 등록하기") */
export function AddPlantLink({ canAdd, coach }: { canAdd: boolean; coach: boolean }) {
  const coachAttr = coach ? { "data-coach": "registerPlant" } : {};
  const [toast, setToast] = useState(false);
  const close = useCallback(() => setToast(false), []);
  const className = topBarTextActionStrong;
  if (canAdd)
    return (
      <Link href="/plants/new" className={className} {...coachAttr}>
        식물 추가
      </Link>
    );
  return (
    <>
      <button type="button" className={className} onClick={() => setToast(true)} {...coachAttr}>
        식물 추가
      </button>
      {toast && <Toast message={ERROR_MESSAGES.PLANT_LIMIT} onClose={close} />}
    </>
  );
}
