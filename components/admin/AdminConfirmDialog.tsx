import type { ReactNode } from "react";
import { AdminButton } from "./AdminButton";
import { AdminDialog } from "./AdminDialog";
import { AdminNotice } from "./AdminNotice";

/**
 * 되돌릴 수 없는 삭제를 확인받는 팝업(설명·요약 박스는 children). 처리 중에는 취소·확인 단추가 모두 막힌다.
 * onClose는 <dialog>가 닫힐 때, onCancel은 취소 단추(기본은 onClose). 처리 중 닫기 가드는 호출하는 쪽 함수가 정한다.
 */
export function AdminConfirmDialog({ open, onClose, onCancel = onClose, title, error, pending, confirmLabel, onConfirm, children }: { open: boolean; onClose: () => void; onCancel?: () => void; title: string; error: string | null; pending: boolean; confirmLabel: string; onConfirm: () => void; children: ReactNode }) {
  return (
    <AdminDialog open={open} onClose={onClose} title={title}>
      {children}
      {error && (
        <div className="mt-3">
          <AdminNotice tone="danger">{error}</AdminNotice>
        </div>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <AdminButton variant="secondary" onClick={onCancel} disabled={pending}>
          취소
        </AdminButton>
        <AdminButton variant="danger" onClick={onConfirm} disabled={pending}>
          {confirmLabel}
        </AdminButton>
      </div>
    </AdminDialog>
  );
}
