"use client";
// 네이티브 <dialog>.showModal()을 open 값에 맞춘다. 포커스 가두기·Esc 닫기·뒤 화면 비활성은 브라우저가 맡는다.
import { useEffect, useRef } from "react";

export function useModalDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // React autoFocus는 닫힌 dialog 안에서 실패하고 showModal이 첫 버튼(닫기)으로 옮기므로, 표시한 칸으로 다시 옮긴다
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return ref;
}
