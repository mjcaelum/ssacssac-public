"use client";
// Figma Overlay/Dialog (2087:11053, v1.6 화면 2482:24143). 가운데 확인 팝업. 제목만 있는 팝업도 있다(body 없음). 글과 버튼 사이 32.
// default: 일반 확인, destructive: 삭제·로그아웃·탈퇴처럼 되돌릴 수 없는 행동(확인 버튼 빨강).
// confirm이 없으면 닫기 버튼 하나만(예: 문의처가 없을 때 문의처 안내 팝업).
// pending: 처리 중에는 두 버튼을 막고 Esc로도 닫히지 않는다(탈퇴·게시물 삭제).
import { useId, type ReactNode } from "react";
import { Button } from "./Button";
import { useModalDialog } from "./useModalDialog";

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  body?: ReactNode;
  confirm?: { label: string; onClick: () => void };
  cancelLabel?: string;
  tone?: "default" | "destructive";
  pending?: boolean;
};

export function Dialog({ open, onClose, title, body, confirm, cancelLabel = "취소", tone = "default", pending = false }: Props) {
  const ref = useModalDialog(open);
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => pending && e.preventDefault()}
      aria-busy={pending}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-56px)] max-w-[calc(375px-56px)] rounded-card bg-bg-default px-6 pt-7 pb-5 shadow-floating"
    >
      <h2 id={titleId} className="text-title-2 text-text-primary">
        {title}
      </h2>
      {body && <div className="mt-2 text-body-2-regular text-text-secondary">{body}</div>}
      <div className="mt-8 flex gap-2">
        <Button variant="neutral" size="m" className="flex-1" onClick={onClose} disabled={pending}>
          {cancelLabel}
        </Button>
        {confirm && (
          <Button variant={tone === "destructive" ? "destructive" : "primary"} size="m" className="flex-1" onClick={confirm.onClick} disabled={pending}>
            {confirm.label}
          </Button>
        )}
      </div>
    </dialog>
  );
}
