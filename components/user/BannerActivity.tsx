// Figma Banner/Activity (2482:33287): 소모임 화면 "함께 해요" 환경활동 배너. 연한 초록 바탕, 오른쪽 위 선인장 그림.
// 제목 Title 3 · 날짜 줄 · 아래 줄(같이 가는 멤버 동그라미 + "우리 모임 N명 참여 예정" + 버튼).
// 버튼 동작(외부 신청 링크 → "신청하셨나요?" 팝업)은 쓰는 곳이 onAction으로 넘긴다(useActivityApply).
import Image from "next/image";
import { Avatar } from "@/components/user/Avatar";
import { GROUP_GOING_AVATARS } from "@/lib/domain/constants";

type Props = {
  title: string;
  dateLabel: string; // "11월 30일 토요일"
  goingCount: number;
  goingAvatars: (string | null)[]; // 최대 3개 보여 준다
  actionLabel?: string; // 시안 기본 "참여하기"
  applied?: boolean; // 이미 "신청했어요"라고 답함 → 회색 버튼(설계서 10장)
  onAction: () => void;
};

export function BannerActivity({ title, dateLabel, goingCount, goingAvatars, actionLabel = "참여하기", applied = false, onAction }: Props) {
  return (
    <section className="relative flex flex-col gap-3 overflow-clip rounded-card bg-primitive-green-100 p-4">
      <Image src="/assets/illustration/cactus.png" alt="" width={43} height={53} className="absolute top-[15px] right-[39px] h-[53px] w-[43px]" />
      {/* 오른쪽 여백 80: 선인장 왼쪽 끝(안쪽 여백에서 66)과 글자 사이를 14 띄운다(64일 때는 긴 제목이 그림에 닿았다).
          긴 제목은 낱말 단위로 줄을 바꾸고(break-keep) 줄 길이를 고르게 한다 */}
      <div className="flex flex-col gap-1 pr-20">
        <p className="text-title-3 text-balance break-keep text-text-primary">{title}</p>
        <p className="text-caption-1-regular text-text-secondary">{dateLabel}</p>
      </div>
      <div className="flex items-center gap-2">
        {goingAvatars.length > 0 && (
          <span className="flex shrink-0 -space-x-1.5">
            {goingAvatars.slice(0, GROUP_GOING_AVATARS).map((src, i) => (
              <Avatar key={i} src={src} className="size-[26px] border-2 border-bg-default" />
            ))}
          </span>
        )}
        <p className="min-w-0 flex-1 text-caption-1-regular text-text-secondary">
          우리 모임 <b className="font-bold text-text-brand">{goingCount}명</b> 참여 예정
        </p>
        <button type="button" onClick={onAction} className={`flex h-10 shrink-0 items-center lift-h rounded-md px-4 text-label-bold ${applied ? "bg-primitive-grey-200 text-text-secondary" : "bg-bg-button text-text-on-brand"}`}>
          {actionLabel}
        </button>
      </div>
    </section>
  );
}
