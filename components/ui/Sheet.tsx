"use client";
// 바텀 시트 = Figma Sheet/Header (2087:10964) + 본문. 본문에는 SheetOptionRow·SheetPlantRow 등을 쌓는다.
// 네이티브 <dialog>라 포커스 가두기는 브라우저가 맡고, Esc는 onCancel에서 onClose로 넘기고, 어두운 바깥을 누르면 닫는다.
// 올라오고 내려가는 움직임은 globals.css의 .sheet(@starting-style, 지원 안 하면 바로 뜬다).
import { useId, type ReactNode } from "react";
import { IconClose } from "@/components/icons";
import { useModalDialog } from "./useModalDialog";

type Props = { open: boolean; onClose: () => void; title: string; children: ReactNode };

// 바텀 시트 틀(화면 아래 붙임·폭·위 모서리·바탕). SheetConfirm도 쓴다. 손잡이는 시안 두 컴포넌트 값이 달라 각자 둔다.
export const sheetFrame = "mx-auto mt-auto mb-0 w-full max-w-app rounded-t-2xl bg-bg-default";

export function Sheet({ open, onClose, title, children }: Props) {
  const ref = useModalDialog(open);
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Esc도 호출자의 open을 거쳐 닫는다(닫기를 막는 호출자가 있어서. close 이벤트는 이미 닫힌 뒤라 못 막는다)
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby={titleId}
      className={`sheet ${sheetFrame} max-h-[85dvh] flex-col pb-[env(safe-area-inset-bottom)] open:flex`}
    >
      <div className="flex justify-center pt-2">
        <span className="h-1 w-9 rounded-[2px] bg-primitive-grey-300" />
      </div>
      <div className="flex items-center px-gutter pt-3 pb-3">
        <h2 id={titleId} className="flex-1 text-title-3 text-text-primary">
          {title}
        </h2>
        <button type="button" aria-label="닫기" onClick={onClose} className="text-icon-default">
          <IconClose className="size-6" />
        </button>
      </div>
      <div className="overflow-y-auto overscroll-contain">{children}</div>
    </dialog>
  );
}
