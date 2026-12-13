"use client";
// "받았어요" 버튼 + 받았어요 확인 시트(M-HM-04, Figma 2066:9838). 홈 배송 배너와 배송 현황에서 쓴다.
// 확인하면 markReceived → 홈으로(배너가 사라지고 씨앗 카드가 생긴 홈을 다시 읽음). 되돌리기는 없다.
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { SheetConfirm } from "@/components/ui/SheetConfirm";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { markReceived } from "@/lib/server/actions/home";

export function ReceivedButton({ children, ...buttonProps }: ButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError, clearError] = useToastState<string>();
  const [pending, startTransition] = useTransition();


  const confirm = () => {
    if (pending) return;
    startTransition(async () => {
      const result = await markReceived();
      setOpen(false);
      if (!result.ok) return setError(result.message);
      router.replace("/home");
      router.refresh();
    });
  };

  return (
    <>
      <Button {...buttonProps} disabled={buttonProps.disabled || pending} aria-busy={pending} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <SheetConfirm
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={confirm}
        iconSrc="/assets/icon3d/check.png"
        title="씨앗을 받으셨나요?"
        description="오늘 바로 심어 주세요!"
        cancelLabel="아직이에요"
        confirmLabel="받았어요"
      />
      {error && <Toast message={error} onClose={clearError} />}
    </>
  );
}
