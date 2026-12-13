"use client";
// 커버 사진 설정 (Figma 2580:22300, mj 2026-11-29). 모임 만들기 ②와 정보 수정이 같이 쓰는 전체 화면(라우트 없음).
// 사진을 끌어 동그라미 영역을 옮기고, 모서리를 끌어 크기를 바꾼다(정사각형, 사진 밖으로 못 나감). 키보드: 화살표 이동, +/- 또는 Shift+화살표 크기.
// 사진은 잘리지 않게 화면 안에 다 보이도록 놓는다(시안은 폭에 맞춰 위아래가 잘림). 네이티브 <dialog>라 Esc = 취소.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { useModalDialog } from "@/components/ui/useModalDialog";
import type { CoverCrop } from "@/types/contracts";
import { initialCrop, moveCrop, resizeCrop, scaleCrop, type Corner, type Dims } from "./coverCrop";

type Props = { src: string; initial: CoverCrop | null; onDone: (crop: CoverCrop) => void; onCancel: () => void };
type Drag = { id: number; mode: Corner | "move"; x: number; y: number; start: CoverCrop; rect: DOMRect };

const MOVE_STEP = 0.02;
const SIZE_STEP = 0.05;
// 보이는 L자 모서리(22×4)를 44px 누름 칸 가운데에 둔다
const CORNERS: { c: Corner; at: string; l: string }[] = [
  { c: "nw", at: "left-0 top-0 cursor-nwse-resize", l: "left-[18px] top-[18px] border-t-4 border-l-4" },
  { c: "ne", at: "left-full top-0 cursor-nesw-resize", l: "left-[4px] top-[18px] border-t-4 border-r-4" },
  { c: "sw", at: "left-0 top-full cursor-nesw-resize", l: "left-[18px] top-[4px] border-b-4 border-l-4" },
  { c: "se", at: "left-full top-full cursor-nwse-resize", l: "left-[4px] top-[4px] border-b-4 border-r-4" },
];

// 폼의 커버 미리보기 칸 높이 140(모임 만들기 ②·정보 수정)
export const coverPreviewH = "h-[140px]";

export function CoverCropEditor({ src, initial, onDone, onCancel }: Props) {
  const ref = useModalDialog(true);
  const photoRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [dims, setDims] = useState<Dims | null>(null);
  const [crop, setCrop] = useState<CoverCrop | null>(null);

  const loaded = (img: HTMLImageElement | null) => {
    if (!img?.naturalWidth || dims) return;
    const d = { w: img.naturalWidth, h: img.naturalHeight };
    setDims(d);
    setCrop(initialCrop(initial, d));
  };

  const start = (e: PointerEvent<HTMLElement>, mode: Drag["mode"]) => {
    if (!crop || !photoRef.current) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, mode, x: e.clientX, y: e.clientY, start: crop, rect: photoRef.current.getBoundingClientRect() };
  };
  const move = (e: PointerEvent<HTMLElement>) => {
    const g = drag.current;
    if (!g || g.id !== e.pointerId || !dims) return;
    const dx = (e.clientX - g.x) / g.rect.width;
    const dy = (e.clientY - g.y) / g.rect.height;
    setCrop(g.mode === "move" ? moveCrop(g.start, dx, dy, dims) : resizeCrop(g.start, g.mode, dx, dy, dims));
  };
  const end = (e: PointerEvent<HTMLElement>) => {
    if (drag.current?.id === e.pointerId) drag.current = null;
  };

  const onKey = (e: KeyboardEvent) => {
    if (!crop || !dims) return;
    const arrows: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    let next: CoverCrop | null = null;
    if (e.key === "+" || e.key === "=") next = scaleCrop(crop, SIZE_STEP, dims);
    else if (e.key === "-") next = scaleCrop(crop, -SIZE_STEP, dims);
    else if (arrows[e.key]) {
      const [ax, ay] = arrows[e.key];
      next = e.shiftKey ? scaleCrop(crop, (ax || -ay) * SIZE_STEP, dims) : moveCrop(crop, ax * MOVE_STEP, ay * MOVE_STEP, dims);
    }
    if (!next) return;
    e.preventDefault();
    setCrop(next);
  };

  const s = dims && Math.min(dims.w, dims.h);
  const box =
    crop && dims && s
      ? { left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${((crop.size * s) / dims.w) * 100}%`, height: `${((crop.size * s) / dims.h) * 100}%` }
      : undefined;

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby="cover-crop-title"
      className="m-0 h-dvh max-h-none select-none w-full max-w-none flex-col bg-primitive-grey-900 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-text-on-brand open:flex"
    >
      <div className="mx-auto flex h-(--topbar-h) w-full max-w-app shrink-0 items-center px-gutter">
        <button type="button" onClick={onCancel} className="w-12 text-left text-body-1-medium">
          취소
        </button>
        <h2 id="cover-crop-title" className="flex-1 text-center text-body-1-bold">
          커버 사진 설정
        </h2>
        <button type="button" disabled={!crop} onClick={() => crop && onDone(crop)} className="w-12 text-right text-body-1-bold text-primitive-green-500 disabled:text-text-tertiary">
          완료
        </button>
      </div>
      <p id="cover-crop-hint" className="shrink-0 text-center text-caption-1-regular text-text-tertiary">
        사진을 끌어 옮기고, 모서리를 끌어 크기를 맞춰요
      </p>

      {/* 사진 비율을 알면 컨테이너 단위로 화면 안에 꽉 맞춘다(측정 없이) */}
      <div className="flex min-h-0 flex-1 items-center justify-center p-3 [container-type:size]">
        <div
          ref={photoRef}
          className="relative"
          style={dims ? { width: `min(100cqw, ${(dims.w / dims.h) * 100}cqh)`, aspectRatio: `${dims.w} / ${dims.h}` } : { width: 0, height: 0 }}
        >
          <div className="absolute inset-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- 고른 파일·Storage 사진, 비율을 읽어야 한다 */}
            <img ref={loaded} src={src} alt="" onLoad={(e) => loaded(e.currentTarget)} draggable={false} className="block size-full max-w-none select-none" />
            {box && <span aria-hidden className="pointer-events-none absolute rounded-full border border-text-on-brand outline-[9999px] outline-text-primary/60 outline-solid" style={box} />}
          </div>
          {box && (
            <div
              role="group"
              tabIndex={0}
              aria-label={`동그라미 영역, 크기 ${Math.round(crop!.size * 100)}%`}
              aria-describedby="cover-crop-keys"
              onKeyDown={onKey}
              onPointerDown={(e) => start(e, "move")}
              onPointerMove={move}
              onPointerUp={end}
              onPointerCancel={end}
              className="absolute cursor-move touch-none border border-text-on-brand/70 outline-offset-4 focus-visible:outline-2 focus-visible:outline-border-brand"
              style={box}
            >
              {CORNERS.map(({ c, at, l }) => (
                <span
                  key={c}
                  aria-hidden
                  onPointerDown={(e) => start(e, c)}
                  onPointerMove={move}
                  onPointerUp={end}
                  onPointerCancel={end}
                  className={`absolute size-11 -translate-x-1/2 -translate-y-1/2 touch-none ${at}`}
                >
                  <span className={`absolute size-[22px] border-text-on-brand ${l}`} />
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <p id="cover-crop-keys" className="sr-only">
        화살표로 옮기고, 더하기·빼기 또는 Shift와 화살표로 크기를 바꿔요
      </p>
    </dialog>
  );
}
