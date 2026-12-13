"use client";
// M-MG-02 대표 사진 + 대표 사진 시트 (Figma 2066:13182, 시트 2125:3473).
// 앨범에서 고르기 / 이 식물의 기록에서 고르기(기록 사진이 있을 때) / 기본 그림으로 바꾸기(내 사진일 때).
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { CameraBadge } from "@/components/ui/Badge";
import { Sheet } from "@/components/ui/Sheet";
import { sheetActionRowClass } from "@/components/ui/SheetOptionRow";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { IllustrationSprout } from "@/components/user/IllustrationSprout";
import { PlantThumb } from "@/components/user/PlantThumb";
import { plantPhotoH } from "@/components/user/sizes";
import { uploadPhoto } from "@/components/user/uploadPhoto";
import { setPlantPhoto } from "@/lib/server/actions/plants";

type Props = { plantId: string; imageUrl: string | null; hasCustomPhoto: boolean; hasPostPhotos: boolean };

const row = `${sheetActionRowClass} text-text-primary`;

export function PlantPhoto({ plantId, imageUrl, hasCustomPhoto, hasPostPhotos }: Props) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError, clearError] = useToastState<string>();
  const [pending, startTransition] = useTransition();
  const fileId = useId();

  const fromAlbum = (file: File) => {
    setOpen(false);
    const url = URL.createObjectURL(file);
    setPreview(url); // 고른 사진을 바로 보여 주고, 실패하면 되돌린다
    startTransition(async () => {
      const up = await uploadPhoto(file, "plant");
      const result = up.ok ? await setPlantPhoto(plantId, { kind: "upload", path: up.path }) : up;
      if (!result.ok) setError(result.message);
      setPreview(null);
      URL.revokeObjectURL(url);
    });
  };

  const toDefault = () => {
    setOpen(false);
    startTransition(async () => {
      const result = await setPlantPhoto(plantId, { kind: "default" });
      if (!result.ok) setError(result.message);
    });
  };

  return (
    <>
      <div className="relative">
        <button type="button" aria-label="대표 사진 바꾸기" aria-haspopup="dialog" disabled={pending} onClick={() => setOpen(true)} className="block w-full">
          <PlantThumb src={preview ?? imageUrl} className={`${plantPhotoH} w-full rounded-card bg-bg-elevated`} fallback={<IllustrationSprout size={120} />} />
        </button>
        <CameraBadge disabled={pending} aria-busy={pending} onClick={() => setOpen(true)} className="absolute right-3 bottom-3" />
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="대표 사진">
        <div className="pb-5">
          <label htmlFor={fileId} className={`${row} cursor-pointer`}>
            앨범에서 고르기
          </label>
          <input
            id={fileId}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) fromAlbum(file);
            }}
          />
          {hasPostPhotos && (
            <Link href={`/plants/${plantId}/photo`} className={row}>
              이 식물의 기록에서 고르기
            </Link>
          )}
          {hasCustomPhoto && (
            <button type="button" className={row} onClick={toDefault}>
              기본 그림으로 바꾸기
            </button>
          )}
        </div>
      </Sheet>
      {error && <Toast message={error} onClose={clearError} />}
    </>
  );
}
