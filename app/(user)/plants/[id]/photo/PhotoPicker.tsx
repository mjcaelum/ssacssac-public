"use client";
// M-MG-02 기록 사진에서 고르기 (Figma 2125:3590): 3열 격자에서 하나를 골라 "대표 사진으로 정하기".
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { IconCheck } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { monthDot } from "@/components/user/format";
import { setPlantPhoto } from "@/lib/server/actions/plants";
import type { PlantPostPhoto } from "@/types/contracts";

export function PhotoPicker({ plantId, photos }: { plantId: string; photos: PlantPostPhoto[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError, clearError] = useToastState<string>();
  const [pending, startTransition] = useTransition();

  const save = () => {
    if (!selected || pending) return;
    startTransition(async () => {
      const result = await setPlantPhoto(plantId, { kind: "post", path: selected });
      if (!result.ok) return setError(result.message);
      router.replace(`/plants/${plantId}`);
    });
  };

  return (
    <>
      <main className="flex-1 px-gutter-card">
        <p className="px-1 pt-1 pb-2 text-label-regular text-text-secondary">이 식물의 기록에 올린 사진이에요. 하나를 골라 주세요.</p>
        {photos.length === 0 ? (
          <p className="py-16 text-center text-label-regular text-text-tertiary">기록에 올린 사진이 없어요</p>
        ) : (
          <ul className="grid grid-cols-3 gap-1">
            {photos.map((photo) => {
              const on = photo.path === selected;
              return (
                <li key={photo.path}>
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={`${monthDot(photo.date)} 사진`}
                    onClick={() => setSelected(photo.path)}
                    className={`relative block aspect-square w-full overflow-hidden rounded-md bg-bg-subtle ${on ? "ring-2 ring-border-brand ring-inset" : ""}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
                    <img src={photo.url} alt="" className="size-full object-cover" />
                    <span className="absolute bottom-2 left-2 text-caption-2-medium text-text-on-brand [text-shadow:0_0_4px_rgb(0_0_0/0.5)]">
                      {monthDot(photo.date)}
                    </span>
                    {on && (
                      <span className="absolute top-2 right-2 flex size-[22px] items-center justify-center rounded-full bg-bg-brand text-text-on-brand">
                        <IconCheck className="size-3.5" strokeWidth={2.4} />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      <div className="px-gutter pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        <Button className="w-full" disabled={!selected || pending} aria-busy={pending} onClick={save}>
          대표 사진으로 정하기
        </Button>
      </div>
      {error && <Toast message={error} onClose={clearError} />}
    </>
  );
}
