// 홈 배송·시즌 소식 한 줄(시안 2738:44022: 연한 초록 바탕 + 브랜드 초록 글자). 예전 맨 위 확성기 배너 내용.
// 자리(page.tsx): 내 식물 카드 맨 아래(식물이 있으면 캐러셀 첫 카드).
// 배송 배너(받기 전)가 먼저, 없으면 시즌 안내(homeSlot). 문구는 설계서 5장·10장 고정 문구.
// 받았어요 버튼·7일 지남 문의는 시안에 없어 줄 안·아래에 그대로 둔다.
import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevronRight } from "@/components/icons";
import { ContactButton } from "@/components/user/ContactButton";
import { monthDayKo } from "@/components/user/format";
import { campaignName, nextSeasonText } from "@/components/user/postText";
import { ReceivedButton } from "@/components/user/ReceivedButton";
import { DELIVERY_LATE_DAYS, SEASON_WEEKS } from "@/lib/domain/constants";
import { DELIVERY_NOTICE_TEXT, POST_NOTE } from "@/lib/domain/delivery";
import type { DeliveryBanner, HomeSlot } from "@/types/contracts";

// shipped만 첫 줄 "씨앗을 보냈어요" + 둘째 줄 POST_NOTE로 나눈다
const DELIVERY_TEXT: Record<DeliveryBanner["stage"], string> = { ...DELIVERY_NOTICE_TEXT, shipped: "씨앗을 보냈어요" };

type Strip = { text: string; sub?: string; href?: string; externalHref?: string; action?: ReactNode; after?: ReactNode };

function strip({ delivery, slot }: { delivery: DeliveryBanner | null; slot: HomeSlot | null }): Strip | null {
  if (delivery) {
    const shipped = delivery.stage === "shipped";
    return {
      text: DELIVERY_TEXT[delivery.stage],
      sub: shipped ? POST_NOTE : undefined,
      href: "/delivery",
      action: shipped && (
        <ReceivedButton size="s" variant="secondary" className="shrink-0">
          받았어요
        </ReceivedButton>
      ),
      after: delivery.isLate && (
        // ContactButton이 <dialog>를 그리므로 <p>가 아닌 <div>
        <div className="px-1 text-caption-1-regular">
          보낸 지 {DELIVERY_LATE_DAYS}일이 지났어요. 아직 받지 못했다면{" "}
          <ContactButton contact={delivery.contact} className="text-caption-1-medium underline">
            문의하기
          </ContactButton>
        </div>
      ),
    };
  }
  if (!slot) return null;
  const season = campaignName(slot.seasonNumber);
  switch (slot.kind) {
    case "soon":
      return { text: `${season} · 곧 시작해요`, sub: `${monthDayKo(slot.startDate)}부터 1주차 돌봄이 열려요` };
    case "ended":
      return { text: `${season} · 시즌이 끝났어요`, sub: `${SEASON_WEEKS}주 동안 함께 키워 줘서 고마워요. 기록은 계속 남길 수 있어요` };
    case "apply":
      return {
        text: `${season} · 신청 받는 중`,
        sub: `${monthDayKo(slot.recruitEnd)}까지 신청하면 씨앗을 보내 드려요`,
        externalHref: slot.applyUrl || undefined,
      };
    case "nextSeason":
      return { ...nextSeasonText(slot.seasonNumber, slot.recruitStart), externalHref: slot.applyUrl || undefined };
  }
}

export function HomeNotice({ delivery, slot }: { delivery: DeliveryBanner | null; slot: HomeSlot | null }) {
  const s = strip({ delivery, slot });
  if (!s) return null;
  const linked = Boolean(s.href || s.externalHref);
  const body = (
    <>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-caption-1-medium break-keep">{s.text}</span>
        {s.sub && <span className="text-caption-2-medium break-keep opacity-90">{s.sub}</span>}
      </span>
      {linked && !s.action && <IconChevronRight className="size-3.5 shrink-0" />}
    </>
  );
  const row = "flex min-w-0 flex-1 items-center gap-1.5";
  return (
    <div aria-label="알림" role="group" className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2 rounded-sm bg-bg-brand-weak py-2 pr-2.5 pl-3 text-text-brand">
        {s.href ? (
          <Link href={s.href} className={row}>
            {body}
          </Link>
        ) : s.externalHref ? (
          <a href={s.externalHref} target="_blank" rel="noopener noreferrer" className={row}>
            {body}
          </a>
        ) : (
          <div className={row}>{body}</div>
        )}
        {s.action}
      </div>
      {s.after && <div className="text-text-secondary">{s.after}</div>}
    </div>
  );
}
