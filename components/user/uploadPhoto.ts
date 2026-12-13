"use client";
// 사진 업로드 공통: 긴 변 1600px JPEG로 줄인 뒤(canvas) 서명 URL에 PUT하고, 저장된 path를 돌려준다.
// 형식·크기 최종 검사는 Storage 버킷 설정(JPEG·PNG·WebP, 5MB)이 한다.
// 크기는 줄인 뒤에 본다(운영자 image-upload.ts도 같다)
import { UPLOAD_JPEG_QUALITY, UPLOAD_MAX_BYTES, UPLOAD_MAX_SIDE as MAX_SIDE } from "@/lib/domain/constants";
import { createUploadUrl } from "@/lib/server/actions/upload";
import { fail, type Result, type UploadKind } from "@/types/contracts";

async function toJpeg(file: File): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", UPLOAD_JPEG_QUALITY));
  } catch {
    return null; // 브라우저가 읽지 못하는 형식
  }
}

export async function uploadPhoto(file: File, kind: UploadKind): Promise<Result<{ path: string }>> {
  const blob = await toJpeg(file);
  if (!blob || blob.size > UPLOAD_MAX_BYTES) return fail("UPLOAD_FAILED");
  const signed = await createUploadUrl(kind);
  if (!signed.ok) return signed;
  try {
    const res = await fetch(signed.signedUrl, { method: "PUT", headers: { "content-type": "image/jpeg" }, body: blob });
    if (!res.ok) return fail("UPLOAD_FAILED");
  } catch {
    return fail("UPLOAD_FAILED");
  }
  return { ok: true, path: signed.path };
}
