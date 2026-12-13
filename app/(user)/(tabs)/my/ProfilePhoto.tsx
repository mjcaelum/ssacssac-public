"use client";
// M-MY-01 프로필 사진(60px) + 카메라 배지 → 프로필 사진 시트(2115:2944): 앨범에서 고르기 / 기본 이미지로 바꾸기.
// 고른 사진은 가운데를 정사각으로 잘라(원형 표시) 올린 뒤 setAvatar. 처리 중에는 다시 누르지 못한다.
import { useRef, useState } from "react";
import { CameraBadge } from "@/components/ui/Badge";
import { Sheet } from "@/components/ui/Sheet";
import { SheetOptionRow } from "@/components/ui/SheetOptionRow";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { Avatar } from "@/components/user/Avatar";
import { uploadPhoto } from "@/components/user/uploadPhoto";
import { setAvatar } from "@/lib/server/actions/account";

const SIDE = 512;

async function cropSquare(file: File): Promise<File | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const s = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.min(SIDE, s);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // 투명 PNG가 JPEG에서 검게 되지 않게
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, (bitmap.width - s) / 2, (bitmap.height - s) / 2, s, s, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
    return blob ? new File([blob], "avatar.jpg", { type: "image/jpeg" }) : null;
  } catch {
    return null;
  }
}

export function ProfilePhoto({ avatarUrl }: { avatarUrl: string | null }) {
  const [url, setUrl] = useState(avatarUrl);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError, clearError] = useToastState<string>();
  const input = useRef<HTMLInputElement>(null);

  const apply = async (make: () => Promise<string | null | false>) => {
    setOpen(false);
    setPending(true);
    try {
      const path = await make();
      if (path === false) return setError("사진을 올리지 못했어요");
      const r = await setAvatar(path);
      if (r.ok) setUrl(r.avatarUrl);
      else setError(r.message);
    } catch {
      setError("사진을 바꾸지 못했어요. 다시 시도해 주세요");
    } finally {
      setPending(false);
    }
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    apply(async () => {
      const square = await cropSquare(file);
      if (!square) return false;
      const r = await uploadPhoto(square, "avatar");
      return r.ok ? r.path : false;
    });
  };

  return (
    <div className="relative size-[60px] shrink-0" aria-busy={pending}>
      <Avatar src={url} className={`size-[60px] ${pending ? "opacity-50" : ""}`} />
      <CameraBadge size="s" aria-label="프로필 사진 바꾸기" className="absolute -right-0.5 -bottom-0.5" disabled={pending} onClick={() => setOpen(true)} />
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title="프로필 사진">
        <div className="pb-4">
          <SheetOptionRow selected={false} onClick={() => {
              setOpen(false);
              input.current?.click();
            }}
          >
            앨범에서 고르기
          </SheetOptionRow>
          {url && (
            <SheetOptionRow selected={false} onClick={() => apply(async () => null)}>
              기본 이미지로 바꾸기
            </SheetOptionRow>
          )}
        </div>
      </Sheet>
      {error && <Toast message={error} onClose={clearError} />}
    </div>
  );
}
