"use client";
// M-LG-04 ③ 개인정보 수집·이용 동의 시트(ApplicantForm에서 옮김). 두 체크박스는 같은 agreed 하나를 바꾼다
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Sheet } from "@/components/ui/Sheet";

type Props = { open: boolean; onClose: () => void; agreed: boolean; setAgreed: (v: boolean) => void; pending: boolean; submit: () => void };

export function ConsentSheet({ open, onClose, agreed, setAgreed, pending, submit }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="개인정보 수집·이용에 동의해 주세요">
      <div className="flex flex-col gap-5 pt-2 pb-[34px]">
        <div className="flex flex-col gap-4 px-gutter">
          <label className="flex items-center gap-3">
            <Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
            <span className="flex-1 text-body-1-bold text-text-primary">모두 동의해요</span>
          </label>
          <div className="h-px bg-border-default" />
          <label className="flex items-center gap-3">
            <Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)} aria-describedby="applicant-consent" />
            <span className="flex-1 text-body-2-medium text-text-primary">[필수] 개인정보 수집·이용 동의</span>
          </label>
          <div id="applicant-consent" className="flex flex-col gap-1 rounded-md bg-bg-subtle p-3.5 text-caption-1-regular text-text-secondary">
            <p>수집 항목: 이름, 전화번호</p>
            <p>이용 목적: 씨앗의 숲 신청 내역 확인과 배송 안내, 환경활동 참여 확인</p>
            <p>보관 기간: 회원 탈퇴할 때까지</p>
          </div>
        </div>
        <div className="px-gutter">
          <Button className="w-full" disabled={!agreed || pending} aria-busy={pending} onClick={submit}>
            {pending ? "신청 내역을 찾는 중이에요" : "동의하고 신청 내역 찾기"}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
