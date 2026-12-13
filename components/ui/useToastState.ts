"use client";
// 토스트 상태 한 쌍: [값, 바꾸기, 지우기]. 지우기는 늘 같은 함수라 <Toast onClose>에 그대로 넘긴다(Toast의 3초 타이머가 onClose에 걸려 있다).
// <Toast>를 그리는 자리와 key(3초를 다시 셀지)는 화면마다 다르므로 그대로 화면에 둔다:
// key 없음 = 떠 있는 동안 문구가 바뀌어도 다시 세지 않음, key={문구} = 다른 문구일 때만, key={번호} = 매번.
import { useCallback, useState, type Dispatch, type SetStateAction } from "react";

export function useToastState<T>(initial: T | null | (() => T | null) = null): [T | null, Dispatch<SetStateAction<T | null>>, () => void] {
  const [toast, setToast] = useState<T | null>(initial);
  const clear = useCallback(() => setToast(null), []);
  return [toast, setToast, clear];
}
