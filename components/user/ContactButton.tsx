"use client";
// 문의하기 글자 버튼 + 문의처 안내 팝업(M-ST-01 문의, Figma 2120:4377).
// 전화면 "전화 걸기"(tel:), 이메일이면 "메일 보내기"(mailto:), 문의처가 없으면 안내 한 줄과 닫기만.
import { useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/Dialog";
import type { Contact } from "@/types/contracts";

export function ContactButton({ contact, className, children }: { contact: Contact | null; className: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {children}
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="씨앗의 숲 문의"
        body={contact ? contact.value : "문의처가 아직 없어요"}
        cancelLabel="닫기"
        confirm={
          contact
            ? { label: contact.kind === "phone" ? "전화 걸기" : "메일 보내기", onClick: () => {
                  setOpen(false);
                  window.location.assign(contact.href);
                },
              }
            : undefined
        }
      />
    </>
  );
}
