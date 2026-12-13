"use client";
// Figma Sheet/Confirm (2087:11039). 한 가지 행동을 확인하는 바텀 시트: 3D 아이콘, 제목, 설명, 버튼 두 개 (예: 받았어요 확인 M-HM-04).
import Image from "next/image";
import { useId } from "react";
import { Button } from "./Button";
import { sheetFrame } from "./Sheet";
import { useModalDialog } from "./useModalDialog";

type Props = {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  iconSrc: string;
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
};

export function SheetConfirm({ open, onClose, onConfirm, iconSrc, title, description, cancelLabel, confirmLabel }: Props) {
  const ref = useModalDialog(open);
  const titleId = useId();
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby={titleId}
      className={`${sheetFrame} px-gutter pt-3 pb-[max(20px,env(safe-area-inset-bottom))] text-center`}
    >
      <span className="mx-auto block h-1 w-10 rounded-[2px] bg-primitive-grey-200" />
      <Image src={iconSrc} alt="" width={72} height={72} className="mx-auto mt-6" />
      <h2 id={titleId} className="mt-4 text-title-2 text-text-primary">
        {title}
      </h2>
      <p className="mt-1.5 text-body-2-regular text-text-secondary">{description}</p>
      <div className="mt-7 flex gap-2">
        <Button variant="neutral" className="flex-1" onClick={onClose}>
          {cancelLabel}
        </Button>
        <Button className="flex-1" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
