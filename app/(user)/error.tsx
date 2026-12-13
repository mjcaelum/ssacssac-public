"use client";
// 사용자 화면에서 서버 읽기가 실패했을 때. 씨앗 박사(오류 상황, DOCTOR 2026-12-09) + 문구 + 다시 시도.
import { Button } from "@/components/ui/Button";
import { SeedDoctor } from "@/components/user/SeedDoctor";

export default function UserError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main role="alert" className="mx-auto flex min-h-dvh w-full max-w-app flex-col items-center justify-center gap-4 px-gutter text-center">
      <SeedDoctor situation="error" height={120} alt="" />
      <p className="text-body-1-bold text-text-primary">화면을 불러오지 못했어요</p>
      <p className="text-body-2-regular text-text-secondary">잠시 뒤에 다시 시도해 주세요.</p>
      <Button size="m" onClick={reset}>
        다시 시도
      </Button>
    </main>
  );
}
