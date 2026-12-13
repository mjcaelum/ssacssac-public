"use client";
// 카카오 로그인 시작(02-contracts M-LG-01). 콜백(/auth/callback)이 코드 교환·명단 매칭·redirect를 맡는다.
// 넘어가는 동안 카카오 노란색을 지키려고 disabled 대신 aria-disabled로 두 번 누름만 막는다.
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { createBrowserClient } from "@/lib/supabase/browser";

const ERROR_TEXT = "로그인하지 못했어요. 다시 시도해 주세요";

export function KakaoLoginButton({ next, initialError }: { next: string | null; initialError: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(initialError);

  const start = async () => {
    setPending(true);
    setError(false);
    const redirectTo = new URL("/auth/callback", window.location.origin);
    if (next) redirectTo.searchParams.set("next", next);
    try {
      const { error } = await createBrowserClient().auth.signInWithOAuth({
        provider: "kakao",
        // scopes 없음: 기본 scope(닉네임·프로필 사진)만 받는다. 전화번호는 M-LG-04에서 직접 입력(mj 결정 2026-11-25)
        options: { redirectTo: redirectTo.toString() },
      });
      if (error) throw error;
      // 성공하면 카카오 화면으로 넘어가므로 pending을 풀지 않는다
    } catch {
      setPending(false);
      setError(true);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {error && (
        <p role="alert" className="text-center text-caption-1-medium text-text-danger">
          {ERROR_TEXT}
        </p>
      )}
      <Button variant="kakao" className="w-full" onClick={pending ? undefined : start} aria-disabled={pending} aria-busy={pending}>
        카카오로 시작하기
      </Button>
    </div>
  );
}
