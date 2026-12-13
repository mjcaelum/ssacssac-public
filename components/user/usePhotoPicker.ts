"use client";
// 글쓰기 사진 고르기 공통(기록하기, 소모임 글쓰기): 고르기(최대 max장, 넘치면 onError) · 빼기 · 한꺼번에 올리기.
// 수정 모드의 원래 사진은 file 없이 path만 있고 다시 올리지 않는다. 미리보기 주소는 뺄 때와 화면을 떠날 때 정리한다.
import { useEffect, useRef, useState } from "react";
import type { UploadKind } from "@/types/contracts";
import { uploadPhoto } from "./uploadPhoto";

type Photo = { key: string; file?: File; url: string; path?: string };

type Options = {
  initial?: { paths: string[]; urls: string[] };
  max: number;
  kind: UploadKind;
  onError: (message: string) => void;
};

export function usePhotoPicker({ initial, max, kind, onError }: Options) {
  const [photos, setPhotos] = useState<Photo[]>(() => initial?.paths.map((path, i) => ({ key: path, path, url: initial.urls[i] })) ?? []);

  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  });
  useEffect(() => () => photosRef.current.forEach((p) => p.file && URL.revokeObjectURL(p.url)), []);

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const room = max - photos.length;
    if (files.length > room) onError(`사진은 ${max}장까지 올릴 수 있어요`);
    const picked = Array.from(files).slice(0, room);
    setPhotos((prev) => [...prev, ...picked.map((file) => ({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))]);
  };

  const removePhoto = (key: string) =>
    setPhotos((prev) => {
      const gone = prev.find((p) => p.key === key);
      if (gone?.file) URL.revokeObjectURL(gone.url);
      return prev.filter((p) => p.key !== key);
    });

  /** 아직 안 올린 사진만 올린다. 올린 사진은 path를 기억해 다음에 다시 올리지 않는다. failed > 0이면 paths를 쓰지 않는다 */
  const uploadAll = async () => {
    const uploaded = await Promise.all(
      photos.map(async (p) => p.path ?? (await uploadPhoto(p.file!, kind).then((r) => (r.ok ? r.path : null)))),
    );
    setPhotos((prev) => prev.map((p, i) => (uploaded[i] ? { ...p, path: uploaded[i] } : p)));
    return { paths: uploaded as string[], failed: uploaded.filter((p) => p === null).length };
  };

  return { photos, addFiles, removePhoto, uploadAll };
}
