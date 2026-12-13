"use client";
// Figma Overlay/Toast (2087:11024). 화면 아래 12px(--toast-bottom이 있으면 그 높이)에 3초 떠 있다가 onClose.
// 탭 레이아웃은 --toast-bottom을 하단 탭 높이(--tabbar-h) + 10px로, 하단 고정 줄이 있는 화면은 줄 높이 + --toast-gap으로 둔다.
import { useEffect } from "react";

type Props = { message: string; onClose: () => void; action?: { label: string; onClick: () => void } };

export function Toast({ message, onClose, action }: Props) {
  useEffect(() => {
    const t = setTimeout(onClose, 3000);
    return () => clearTimeout(t);
  }, [onClose]);
  return (
    <div className="fixed inset-x-0 bottom-[calc(var(--toast-bottom,12px)+env(safe-area-inset-bottom))] z-(--z-toast) mx-auto max-w-app px-gutter-card">
      <div role="status" className="flex items-center gap-3 rounded-card bg-primitive-grey-800 px-4 py-3.5 shadow-toast">
        <p className="flex-1 text-body-2-medium text-text-on-brand">{message}</p>
        {action && (
          <button type="button" onClick={action.onClick} className="shrink-0 text-label-bold text-primitive-green-500">
            {action.label}
          </button>
        )}
      </div>
    </div>
  );
}
