// M-HM-03 배송 현황 (Figma 2066:10542). 홈 배송 배너 › 에서 열린다.
import Image from "next/image";
import { redirect } from "next/navigation";
import { IconCheck } from "@/components/icons";
import { Tag } from "@/components/ui/Tag";
import { ContactButton } from "@/components/user/ContactButton";
import { monthDotAt } from "@/components/user/format";
import { NavBar } from "@/components/user/NavBar";
import { ReceivedButton } from "@/components/user/ReceivedButton";
import { seasonTag } from "@/components/user/postText";
import { pageShell } from "@/components/user/pageShell";
import { DELIVERY_LATE_DAYS } from "@/lib/domain/constants";
import { POST_NOTE, STAGES } from "@/lib/domain/delivery";
import { getDeliveryStatus } from "@/lib/server/queries/home";

const monthDay = (iso: string | null) => (iso ? monthDotAt(iso) : null);

export default async function DeliveryPage() {
  const status = await getDeliveryStatus();
  if (!status) redirect("/home");

  const current = STAGES.indexOf(status.stage);
  const received = status.stage === "received";
  const steps = [
    { label: "신청 확인", at: status.appliedAt },
    { label: "발송 준비 중", at: status.preparingAt },
    { label: "발송 완료", at: status.shippedAt, note: POST_NOTE },
    // 받았어요 단계는 받은 뒤에만 보인다(시안은 발송 완료까지 3단계)
    ...(received ? [{ label: "받았어요", at: status.receivedAt }] : []),
  ];

  return (
    <div className={pageShell.subtle}>
      <NavBar title="배송 현황" subtle />
      <main className="flex flex-1 flex-col gap-3 px-gutter-card pt-1 pb-6">
        <section className="flex items-center gap-3.5 rounded-card bg-bg-default p-5">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-bg-brand-weak">
            {status.speciesImageUrl ? (
              // 식물 정보 기본 그림(Storage 원격 이미지)
              // eslint-disable-next-line @next/next/no-img-element
              <img src={status.speciesImageUrl} alt="" className="size-10 object-contain" />
            ) : (
              <Image src="/assets/icon3d/flower.png" alt="" width={40} height={40} />
            )}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-title-3 text-text-primary">{status.speciesName} 씨앗</h2>
              <Tag>{seasonTag(status.seasonNumber)}</Tag>
            </div>
            <p className="text-caption-1-regular text-text-tertiary">우편(일반)으로 보내 드려요. 조회 번호는 없어요.</p>
          </div>
        </section>

        <section className="rounded-card bg-bg-default p-5">
          <h2 className="text-title-3 text-text-primary">진행 상황</h2>
          <ol className="mt-4">
            {steps.map((step, i) => {
              const done = i <= current;
              const isCurrent = i === current;
              const last = i === steps.length - 1;
              return (
                <li key={step.label} className="flex gap-3.5" aria-current={isCurrent ? "step" : undefined}>
                  <div className="flex flex-col items-center">
                    <span
                      className={`flex size-6 items-center justify-center rounded-full ${done ? "bg-bg-brand text-text-on-brand" : "bg-bg-subtle"}`}
                    >
                      {done && <IconCheck className="size-3.5" strokeWidth={2.4} />}
                    </span>
                    {!last && <span className={`h-[30px] w-0.5 ${i < current ? "bg-bg-brand-weak" : "bg-bg-subtle"}`} />}
                  </div>
                  <div className={`flex min-w-0 flex-1 flex-col gap-0.5 ${last ? "" : "pb-3.5"}`}>
                    <div className="flex items-center">
                      <p
                        className={`flex-1 ${isCurrent ? "text-body-1-bold text-text-primary" : done ? "text-body-1-medium text-text-secondary" : "text-body-1-medium text-text-disabled"}`}
                      >
                        {step.label}
                        {!done && <span className="sr-only"> (아직)</span>}
                      </p>
                      {done && <p className="text-caption-1-regular text-text-tertiary">{monthDay(step.at)}</p>}
                    </div>
                    {isCurrent && "note" in step && <p className="text-label-regular text-text-brand">{step.note}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {!received && (
          <section
            className={`flex items-center gap-3 rounded-card p-4 ${status.isLate ? "bg-bg-warning-weak" : "bg-bg-elevated"}`}
            role={status.isLate ? "alert" : undefined}
          >
            <Image src="/assets/icon3d/notice.png" alt="" width={32} height={32} className="shrink-0" />
            <p className="flex-1 text-label-regular text-text-secondary">
              {status.isLate ? (
                <>
                  <b className="font-bold text-text-primary">보낸 지 {DELIVERY_LATE_DAYS}일이 지났어요.</b> 아직 받지 못했다면 서울환경연합으로 문의해 주세요.
                </>
              ) : (
                `발송 완료 후 ${DELIVERY_LATE_DAYS}일이 지나도 오지 않으면 서울환경연합으로 문의해 주세요.`
              )}
            </p>
          </section>
        )}
      </main>

      <div className="flex flex-col items-center gap-3 px-gutter pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
        {!received && (
          <ReceivedButton className="w-full" disabled={status.stage !== "shipped"}>
            씨앗 받았어요
          </ReceivedButton>
        )}
        <ContactButton contact={status.contact} className="px-2 py-1 text-label-medium text-text-tertiary">
          문의하기
        </ContactButton>
      </div>
    </div>
  );
}
