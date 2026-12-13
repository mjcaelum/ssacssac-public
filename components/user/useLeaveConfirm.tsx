"use client";
// 쓰던 내용이 있을 때 NavBar 뒤로 가기를 한 번 묻는다(기록하기 2482:23990, 모임 글쓰기에도 같은 모양).
// 쓰는 곳: <NavBar onBack={onBack} /> + {dialog}. 브라우저·안드로이드 뒤로 가기는 막지 않는다.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";

export function useLeaveConfirm(dirty: boolean, title: string) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const dialog = (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      tone="destructive"
      title={title}
      cancelLabel="계속 쓰기"
      confirm={{ label: "나가기", onClick: () => router.back() }}
    />
  );
  return { onBack: dirty ? () => setOpen(true) : undefined, dialog };
}
