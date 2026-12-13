// Figma Indicator/Carousel: 켜진 점 16×6, 꺼진 점 6×6. 간격(gap)·켜진 색은 쓰는 곳마다 시안 값이 달라 받는다.
export function IndicatorDots({
  count,
  index,
  className = "gap-1",
  activeClass = "bg-bg-brand",
}: {
  count: number;
  index: number;
  className?: string;
  activeClass?: string;
}) {
  return (
    <div className={`flex justify-center ${className}`} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`h-1.5 rounded-[3px] ${i === index ? `w-4 ${activeClass}` : "w-1.5 bg-border-strong"}`} />
      ))}
    </div>
  );
}
