// Figma Illustration/새싹 (2500:57256, 120×121). 모임 식물 동그라미(List/My Group 39, Card/Group 49) 등에 크기만 바꿔 쓴다.
import Image from "next/image";

export function IllustrationSprout({ size = 120 }: { size?: number }) {
  return <Image src="/assets/illustration/sprout.png" alt="" width={size} height={Math.round((size * 121) / 120)} className="shrink-0" />;
}
