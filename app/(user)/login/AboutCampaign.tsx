"use client";
// M-LG-01 "씨앗의 숲이 뭔가요?" 글자 버튼 + 안내 팝업(mj 요청 2026-12-11, 시안에 없음).
// 팝업: 캠페인을 짧게 소개하고, 가장 최근 시즌의 신청 안내 링크(운영자가 시즌 설정에 넣은 소개 게시물)를 새 창으로 연다. 시즌이 없으면 닫기만.
import { useState } from "react";
import { IconChevronRight } from "@/components/icons";
import { Dialog } from "@/components/ui/Dialog";
import { openExternal } from "@/components/user/openExternal";
import { campaignName } from "@/components/user/postText";
import { SEASON_WEEKS } from "@/lib/domain/constants";
import type { CampaignIntro } from "@/types/contracts";

export function AboutCampaign({ intro }: { intro: CampaignIntro | null }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mx-auto mt-2 flex items-center gap-1 py-1 text-caption-1-medium text-text-tertiary">
        씨앗의 숲이 뭔가요?
        <IconChevronRight className="size-3" />
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="씨앗의 숲이 뭔가요?"
        cancelLabel="닫기"
        confirm={
          intro
            ? {
                label: `${intro.seasonNumber}기 소개 보기`,
                onClick: () => {
                  void openExternal(intro.url);
                  setOpen(false);
                },
              }
            : undefined
        }
        body={
          <span className="flex flex-col gap-2 break-keep">
            <span>씨앗의 숲은 서울환경연합이 여는 씨앗 키우기 캠페인이에요. 작은 식물을 키워 본 사람이 더 많은 생명을 소중하게 생각한다는 믿음으로 시작했어요.</span>
            <span>신청하면 시즌마다 정한 씨앗을 우편으로 보내 드려요. 씨앗을 받은 뒤 {SEASON_WEEKS}주 동안 매주 미션을 따라 키우고, 자라는 모습을 다른 싹싹이들과 나눠요.</span>
            {intro && <span>{campaignName(intro.seasonNumber)} 이야기는 서울환경연합 소개 글에서 볼 수 있어요.</span>}
          </span>
        }
      />
    </>
  );
}
