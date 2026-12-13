"use client";
// M-MG-03 식물 추가·수정 폼 조각(PlantForm에서 옮김): 라벨 위·값 크게·밑줄 구분의 한 줄(Field), 대표 사진 고르기(PlantPhotoInput)
import type { ReactNode } from "react";
import { IconCamera, IconChevronDown, IconLock } from "@/components/icons";
import { CameraBadge } from "@/components/ui/Badge";
import { PlantThumb } from "@/components/user/PlantThumb";

export function Field({ label, value, placeholder, onClick, hint, locked }: { label: string; value: string | null; placeholder?: string; onClick?: () => void; hint?: ReactNode; locked?: boolean }) {
  const body = (
    <>
      <span className={`flex-1 truncate text-left ${value ? "text-title-2 text-text-primary" : "text-input-placeholder text-text-disabled"}`}>
        {value ?? placeholder}
      </span>
      {onClick && <IconChevronDown className="size-[22px] shrink-0 text-icon-subtle" />}
      {locked && <IconLock className="size-[18px] shrink-0 text-icon-subtle" aria-label="바꿀 수 없음" />}
    </>
  );
  const row = "flex w-full items-center gap-2 border-b border-border-default pb-2.5";
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-label-medium text-text-tertiary">{label}</p>
      {onClick ? (
        <button type="button" aria-haspopup="dialog" aria-label={`${label}: ${value ?? placeholder}`} onClick={onClick} className={row}>
          {body}
        </button>
      ) : (
        <div className={row}>{body}</div>
      )}
      {hint && <p className="text-caption-1-regular text-text-brand">{hint}</p>}
    </div>
  );
}

/** 대표 사진 고르기: 고른 사진·수정이면 썸네일 + 카메라 배지, 아니면 카메라 칸. 고른 뒤 같은 파일을 다시 고를 수 있게 값을 비운다 */
export function PlantPhotoInput({ fileId, imageSrc, editing, onPick }: { fileId: string; imageSrc: string | null; editing: boolean; onPick: (file: File) => void }) {
  return (
    <label htmlFor={fileId} className="relative w-fit cursor-pointer" aria-label="대표 사진 고르기">
      {imageSrc || editing ? (
        <>
          <PlantThumb src={imageSrc} className="size-[72px] rounded-xl bg-bg-placeholder" />
          <CameraBadge size="s" tabIndex={-1} aria-hidden className="pointer-events-none absolute -right-1.5 -bottom-1.5" />
        </>
      ) : (
        <span className="flex size-[72px] items-center justify-center rounded-xl bg-bg-subtle text-icon-brand">
          <IconCamera className="size-[26px]" />
        </span>
      )}
      <input
        id={fileId}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
    </label>
  );
}
