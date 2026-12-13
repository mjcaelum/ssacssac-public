"use client";
// M-C-08 맨 아래 "모임 신고하기" → 신고 시트(M-C-07).
import { useState } from "react";
import { ReportSheet } from "@/components/user/ReportSheet";

export function ReportGroupButton({ groupId }: { groupId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="self-center py-1 text-caption-1-regular text-text-tertiary">
        모임 신고하기
      </button>
      <ReportSheet target={open ? { type: "group", id: groupId } : null} onClose={() => setOpen(false)} />
    </>
  );
}
