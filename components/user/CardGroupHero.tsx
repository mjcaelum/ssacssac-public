// Figma Card/Group Hero (2482:34973): 소모임 화면 맨 위 모임 카드(M-C-02). 사진 200(없으면 회색 + 이미지 아이콘, 형태=1)
// + 이름·식물 칩 + 소개 + 선 아래 "D+N"(함께한 날) · "N명 참여중". 모임장이면 사진 오른쪽 위 "내가 모임장" 배지(형태=모임장).
import { IconImage } from "@/components/icons";
import { ChipPlant } from "@/components/user/ChipPlant";

type Props = {
  name: string;
  speciesName: string;
  intro: string;
  coverUrl: string | null;
  daysTogether: number; // D+N
  memberCount: number;
  isLeader?: boolean;
};

// 사진 높이 200. 소모임 화면 스켈레톤(groups/[id]/loading)도 쓴다.
export const groupHeroPhotoH = "h-[200px]";

export function CardGroupHero({ name, speciesName, intro, coverUrl, daysTogether, memberCount, isLeader = false }: Props) {
  return (
    <section className="relative flex flex-col overflow-clip rounded-card bg-bg-default">
      <div className={`flex ${groupHeroPhotoH} items-center justify-center overflow-clip rounded-card bg-bg-elevated`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
        {coverUrl ? <img src={coverUrl} alt="" className="size-full object-cover" /> : <IconImage className="size-7 text-icon-subtle" />}
      </div>
      {isLeader && (
        <span className="absolute top-3 right-3 rounded-full bg-primitive-grey-900 px-2.5 lift-py-1 text-caption-2-medium text-text-on-brand">내가 모임장</span>
      )}
      <div className="flex flex-col gap-3.5 p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="min-w-0 truncate text-title-2 text-text-primary">{name}</h2>
          <ChipPlant name={speciesName} />
        </div>
        <p className="text-label-regular break-keep text-text-secondary">{intro}</p>
        <div className="flex items-center justify-between border-t border-border-default pt-3.5 text-caption-1-medium text-text-secondary">
          <span>D+{daysTogether}</span>
          <span>{memberCount}명 참여중</span>
        </div>
      </div>
    </section>
  );
}
