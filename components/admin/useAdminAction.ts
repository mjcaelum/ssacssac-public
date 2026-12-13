"use client";
// 운영자 화면의 저장·삭제·일괄 처리 틀: 처리 중 / 오류 / 완료 문구. 입력 값은 이 훅 밖(제어 state·FormData)에 두므로 실패해도 입력은 그대로 남는다.
import { useRef, useState } from "react";
import type { Fail } from "@/types/contracts";

export const SAVED = "저장했어요.";

const NETWORK_FAIL: Fail = { ok: false, code: "INVALID_INPUT", message: "요청을 보내지 못했어요. 잠시 뒤 다시 해 주세요." };

/** 서버 액션이 예외로 끝나도(네트워크 끊김 등) 화면이 await 뒤 "처리 중" 상태에 갇히지 않게 실패 결과로 바꾼다. 서버 액션은 화면에서 이것이나 useAdminAction.run을 거쳐 부른다. */
export async function safely<R>(call: () => Promise<R>): Promise<R | Fail> {
  try {
    return await call();
  } catch {
    return NETWORK_FAIL;
  }
}

type RunOptions<Ok> = {
  /** 호출 직전에 지울 알림 */
  start?: "error" | "done" | "both";
  /** 성공했을 때 보일 문구 */
  done?: string | ((ok: Ok) => string);
  /** 실패 문구를 error 대신 받을 곳. 주면 성공해도 error를 건드리지 않는다 */
  onFail?: (message: string) => void;
  /** false면 성공해도 error를 그대로 둔다 */
  clearErrorOnOk?: boolean;
};

export function useAdminAction(initialDone: string | null = null) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(initialDone);
  const busy = useRef(false);

  /** 처리 중이면 null(중복 눌림 막기). 실패하면 알림을 채우고 null. 성공하면 결과를 돌려준다. */
  async function run<R extends { ok: boolean }>(call: () => Promise<R>, opts: RunOptions<Extract<R, { ok: true }>> = {}): Promise<Extract<R, { ok: true }> | null> {
    if (busy.current) return null;
    busy.current = true;
    setPending(true);
    if (opts.start === "error" || opts.start === "both") setError(null);
    if (opts.start === "done" || opts.start === "both") setDone(null);
    const res = await safely(call);
    busy.current = false;
    setPending(false);
    if (!res.ok) {
      (opts.onFail ?? setError)((res as Fail).message);
      return null;
    }
    const ok = res as Extract<R, { ok: true }>;
    if (!opts.onFail && opts.clearErrorOnOk !== false) setError(null);
    if (opts.done !== undefined) setDone(typeof opts.done === "function" ? opts.done(ok) : opts.done);
    return ok;
  }

  return { pending, error, done, setError, setDone, run };
}
