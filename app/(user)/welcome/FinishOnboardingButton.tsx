"use client";
// 첫 로그인 흐름의 마지막 버튼(M-LG-04 "신청 안 했어요"·"싹싹 시작하기", M-LG-02 "다음"): finishOnboarding 뒤 홈으로 replace.
// 설정 모드(?from=settings)에서는 기록하지 않고 설정으로 돌아간다.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { finishOnboarding } from "@/lib/server/actions/welcome";

export function FinishOnboardingButton({ fromSettings = false, className, children }: { fromSettings?: boolean; className: string; children: ReactNode }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  if (fromSettings)
    return (
      <Link href="/settings" replace className={className}>
        {children}
      </Link>
    );
  return (
    <button
      type="button"
      disabled={pending}
      aria-busy={pending}
      className={className}
      onClick={async () => {
        setPending(true);
        const r = await finishOnboarding().catch(() => null);
        // 못 적으면 proxy가 다시 /welcome으로 돌려보내므로 그대로 두고 다시 누르게 한다
        if (r?.ok) router.replace("/home");
        else setPending(false);
      }}
    >
      {children}
    </button>
  );
}
