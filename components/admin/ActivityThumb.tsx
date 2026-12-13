import { IconImage } from "@/components/icons";

/** 환경활동 그림 칸(정사각형 size px, 없으면 아이콘). 목록은 44, 수정 카드는 2:1 상자 안에서 채운다 */
export function ActivityThumb({ src, size }: { src: string | null; size: number }) {
  return (
    <div style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-primitive-grey-200">
      {/* eslint-disable-next-line @next/next/no-img-element -- 서명 URL·blob 미리보기 */}
      {src ? <img src={src} alt="" className="size-full object-cover" /> : <IconImage className="size-5 text-icon-subtle" aria-hidden />}
    </div>
  );
}
