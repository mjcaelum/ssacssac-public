// 프로필 사진 동그라미. 사진이 없으면 시안의 기본 모양(연한 초록 원).
export function Avatar({ src, className }: { src: string | null; className: string }) {
  return (
    <span className={`block shrink-0 overflow-hidden rounded-full bg-primitive-green-100 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
      {src && <img src={src} alt="" className="size-full object-cover" />}
    </span>
  );
}
