// 운영자 그림 올리기(식물 정보·광고 배너·환경활동 공통). 긴 변 1600px JPEG로 줄여 서명 URL로 올린다.
import { useState, type ChangeEvent } from "react";
import type { UploadKind } from "@/types/contracts";
import { UPLOAD_JPEG_QUALITY, UPLOAD_MAX_BYTES, UPLOAD_MAX_MB, UPLOAD_MAX_SIDE } from "@/lib/domain/constants";
import { adminButtonClass } from "./AdminButton";
import { createUploadUrl } from "./api";

/** 원본 가로·세로를 받아 올리면 안 될 때 문구를 돌려준다(배너만 넘긴다) */
type SizeCheck = (w: number, h: number) => string | null;

/** 긴 변 1600px JPEG로 줄인다(canvas). 실패하면 null */
async function shrink(file: File, checkSize?: SizeCheck): Promise<Blob | { error: string } | null> {
  try {
    const bmp = await createImageBitmap(file);
    const error = checkSize?.(bmp.width, bmp.height); // 리사이즈 전 원본 크기
    if (error) return { error };
    const k = Math.min(1, UPLOAD_MAX_SIDE / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    return await new Promise((res) => c.toBlob(res, "image/jpeg", UPLOAD_JPEG_QUALITY));
  } catch {
    return null;
  }
}

/** 성공하면 저장된 경로와 미리보기 주소, 실패하면 화면에 보일 문구 */
async function uploadAdminImage(kind: Extract<UploadKind, "species" | "banner" | "activity">, file: File, checkSize?: SizeCheck): Promise<{ ok: true; path: string; preview: string } | { ok: false; message: string }> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { ok: false, message: "JPEG, PNG, WebP 이미지만 올릴 수 있어요." };
  const shrunk = await shrink(file, checkSize);
  if (shrunk && "error" in shrunk) return { ok: false, message: shrunk.error };
  const blob = shrunk;
  // 크기는 줄인 뒤에 본다(사용자 uploadPhoto.ts와 같게)
  if (blob && blob.size > UPLOAD_MAX_BYTES) return { ok: false, message: `이미지는 ${UPLOAD_MAX_MB}MB까지 올릴 수 있어요.` };
  const url = blob && (await createUploadUrl(kind));
  if (!blob || !url) return { ok: false, message: "이미지를 읽지 못했어요. 다른 파일로 다시 시도해 주세요." };
  if (!url.ok) return { ok: false, message: url.message };
  const put = await fetch(url.signedUrl, { method: "PUT", headers: { "content-type": "image/jpeg" }, body: blob }).catch(() => null);
  if (!put?.ok) return { ok: false, message: "이미지를 올리지 못했어요. 다시 시도해 주세요." };
  return { ok: true, path: url.path, preview: URL.createObjectURL(blob) };
}

/** 파일 input의 onChange용. 올리는 동안 uploading, 실패 문구는 setError로 넘기고 성공하면 onUploaded */
export function useImageUpload(kind: Parameters<typeof uploadAdminImage>[0], setError: (message: string | null) => void, onUploaded: (path: string, preview: string) => void, checkSize?: SizeCheck) {
  const [uploading, setUploading] = useState(false);
  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setUploading(true);
    const up = await uploadAdminImage(kind, file, checkSize);
    setUploading(false);
    if (!up.ok) return setError(up.message);
    onUploaded(up.path, up.preview);
  }
  return { uploading, onFile };
}

/** 이미지 칸 하나의 상태(올린 경로·미리보기)와 올리기. 처음 값은 저장된 경로·주소 */
export function useImageField(kind: Parameters<typeof uploadAdminImage>[0], initial: { path: string | null; url: string | null }, setError: (message: string | null) => void, checkSize?: SizeCheck) {
  const [imagePath, setImagePath] = useState<string | null>(initial.path);
  const [preview, setPreview] = useState<string | null>(initial.url);
  const { uploading, onFile } = useImageUpload(kind, setError, (path, url) => (setImagePath(path), setPreview(url)), checkSize);
  return { imagePath, preview, uploading, onFile };
}

/** 파일 고르기 단추(<label>)의 클래스. 안의 input은 sr-only */
export const IMAGE_FILE_BUTTON_CLASS = `${adminButtonClass("secondary", "s")} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-border-brand`;
