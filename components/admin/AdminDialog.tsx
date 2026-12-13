"use client";
// 운영자 화면의 가운데 팝업(폼·확인). 네이티브 <dialog>라 포커스 가두기·Esc 닫기는 브라우저가 맡는다.
import { useId, type ReactNode } from "react";
import { useModalDialog } from "@/components/ui/useModalDialog";

export function AdminDialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useModalDialog(open);
  const titleId = useId();
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby={titleId} className="m-auto w-[440px] max-w-[calc(100%-48px)] rounded-card bg-bg-default p-7 shadow-floating">
      <h2 id={titleId} className="text-title-2 text-text-primary">
        {title}
      </h2>
      {open && <div className="mt-4">{children}</div>}
    </dialog>
  );
}
