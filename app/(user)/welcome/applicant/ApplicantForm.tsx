"use client";
// M-LG-04: ① 전화번호(11자리가 차면 자동으로 ②) → ② 이름(새 칸이 위, 전화번호 칸은 아래에 남아 고칠 수 있음) → ③ 개인정보 동의 시트 → submitApplicantInfo.
// FOUND면 신청 내역 확인으로, 못 찾음·이미 연결은 같은 화면의 결과 상태. 설정 모드는 뒤로 가기, 연결됨이면 보기만.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { buttonClass } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { ContactButton } from "@/components/user/ContactButton";
import { NavBar } from "@/components/user/NavBar";
import { campaignName } from "@/components/user/postText";
import { APPLICANT_NAME_MAX as NAME_MAX, APPLICANT_PHONE_DIGITS as PHONE_DIGITS } from "@/lib/domain/constants";
import { formatPhone, isValidPhone, normalizePhone, phoneInputDigits } from "@/lib/domain/phone";
import { submitApplicantInfo } from "@/lib/server/actions/welcome";
import type { ApplicantInfo, ApplicantMatch } from "@/types/contracts";
import { FinishOnboardingButton } from "../FinishOnboardingButton";
import { Bottom, Field, inputClass, Question, ResultBody, Shell } from "./ApplicantParts";
import { ConsentSheet } from "./ConsentSheet";
import { useKeyboardInset } from "./useKeyboardInset";

type Miss = Exclude<ApplicantMatch, { match: "FOUND" }>;

const primaryClass = `flex w-full ${buttonClass("primary", "l")}`;
const neutralClass = `flex w-full ${buttonClass("neutral", "l")}`;
const textLinkClass = "px-2 py-1 text-caption-1-medium text-text-tertiary";


export function ApplicantForm({ info, fromSettings }: { info: ApplicantInfo; fromSettings: boolean }) {
  const header = fromSettings ? (
    <NavBar title="" backHref="/settings" />
  ) : (
    <header className="box-content flex h-(--topbar-h) items-center justify-end pt-[env(safe-area-inset-top)] pr-gutter pl-3">
      {/* 신청하지 않은 사람은 신청 정보를 저장하지 않고 첫 로그인 흐름만 끝낸 뒤 홈으로 */}
      <FinishOnboardingButton className="py-1 text-label-medium text-text-tertiary">신청 안 했어요</FinishOnboardingButton>
    </header>
  );
  if (fromSettings && info.status === "linked" && info.linked)
    return (
      <Shell header={header}>
        <ResultBody
          icon="/assets/icon3d/check.png"
          title="신청 내역이 연결돼 있어요"
          body="바꾸려면 문의해 주세요."
          cardTitle="신청 정보"
          rows={[
            ["시즌", campaignName(info.linked.seasonNumber)],
            ["이름", info.linked.name],
            ["전화번호", info.linked.phoneDisplay],
          ]}
        />
        <Bottom>
          <ContactButton contact={info.contact} className={primaryClass}>
            문의하기
          </ContactButton>
        </Bottom>
      </Shell>
    );
  return <Flow info={info} fromSettings={fromSettings} header={header} />;
}

function Flow({ info, fromSettings, header }: { info: ApplicantInfo; fromSettings: boolean; header: ReactNode }) {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "name">("phone");
  const [name, setName] = useState(info.input?.name ?? "");
  const [digits, setDigits] = useState(info.input?.phoneDisplay.replace(/\D/g, "") ?? "");
  const [sheetOpen, setSheetOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [pending, setPending] = useState(false);
  // 입력은 저장했지만(pending) 첫 로그인 흐름을 끝내지 않고 다시 온 사람은 결과 화면부터 보여 준다(spec 8.1 확인).
  // 저장된 값만으로는 못 찾음·이미 연결을 구분하지 못해 못 찾음 화면으로 둔다
  const [miss, setMiss] = useState<Miss | null>(() =>
    !fromSettings && info.status === "pending" && info.input
      ? { match: "NOT_FOUND", name: info.input.name, phoneDisplay: info.input.phoneDisplay, contact: info.contact }
      : null,
  );
  const [toast, setToast, clearToast] = useToastState<string>();
  const nameRef = useRef<HTMLInputElement>(null);
  const resultTitleRef = useRef<HTMLHeadingElement>(null);
  const keyboard = useKeyboardInset();
  // 결과 화면으로 바뀌면 포커스가 body로 떨어지므로 제목으로 옮겨 스크린리더가 결과를 읽게 한다
  useEffect(() => {
    if (miss) resultTitleRef.current?.focus();
  }, [miss]);

  const nameValid = name.trim().length > 0;
  const phoneValid = isValidPhone(normalizePhone(digits));
  const canNext = step === "phone" ? phoneValid : nameValid && phoneValid;

  const toName = () => {
    // 같은 탭 안에서 바로 포커스를 옮겨야 iOS에서 키보드가 닫히지 않는다
    // 칸이 펼쳐지는 중(높이 0에서 시작)이라 브라우저가 스스로 스크롤해 맞추지 않게 한다
    flushSync(() => setStep("name"));
    nameRef.current?.focus({ preventScroll: true });
  };

  const next = () => {
    if (!canNext) return;
    if (step === "name") return setSheetOpen(true);
    toName();
  };

  const submit = async () => {
    if (!agreed || pending) return;
    setPending(true);
    const r = await submitApplicantInfo({ name, phone: digits, agreed: true }).catch(() => null);
    if (r?.ok && r.match === "FOUND") return router.replace(fromSettings ? "/welcome/application?from=settings" : "/welcome/application");
    setPending(false);
    setSheetOpen(false);
    if (r?.ok) setMiss(r);
    else setToast(r?.message ?? "확인하지 못했어요. 다시 시도해 주세요");
  };

  if (miss) {
    const linked = miss.match === "ALREADY_LINKED";
    const retry = () => {
      setMiss(null);
      setStep("phone");
      setAgreed(false);
    };
    const start = (
      <FinishOnboardingButton fromSettings={fromSettings} className={linked ? textLinkClass : primaryClass}>
        {fromSettings ? "설정으로 돌아가기" : "싹싹 시작하기"}
      </FinishOnboardingButton>
    );
    const contact = (
      <ContactButton contact={miss.contact} className={linked ? primaryClass : textLinkClass}>
        문의하기
      </ContactButton>
    );
    return (
      <Shell header={fromSettings ? header : null}>
        <ResultBody
          titleRef={resultTitleRef}
          icon={linked ? "/assets/icon3d/lock.png" : "/assets/icon3d/search.png"}
          title={linked ? "이미 다른 계정에 연결된 신청이에요" : "신청 내역을 찾지 못했어요"}
          body={
            linked ? (
              <>
                카카오 계정을 바꾸셨다면 문의처로 알려 주세요.
                <br />
                운영자가 확인한 뒤 연결해 드려요.
              </>
            ) : (
              <>
                입력한 정보는 저장해 둘게요.
                <br />
                운영자가 명단을 확인하면 자동으로 연결돼요.
              </>
            )
          }
          cardTitle="입력한 정보"
          rows={[
            ["이름", miss.name],
            ["전화번호", miss.phoneDisplay],
          ]}
        />
        <Bottom>
          {linked ? contact : start}
          <button type="button" className={neutralClass} onClick={retry}>
            다시 입력하기
          </button>
          {linked ? start : contact}
        </Bottom>
        {toast && <Toast message={toast} onClose={clearToast} />}
      </Shell>
    );
  }

  return (
    <Shell header={header}>
      <form
        className="flex flex-col gap-8 px-gutter pt-5 pb-40"
        onSubmit={(e) => {
          e.preventDefault();
          next();
        }}
      >
        {/* 두 질문을 한 칸에 겹쳐 두고 투명도로 바꾼다(높이는 두 줄짜리에 맞춰 고정, 아래 칸이 튀지 않게) */}
        <div className="grid">
          <Question active={step === "phone"} sub="신청 내역을 찾아 배송 안내를 보여 드려요">
            씨앗의 숲에 신청할 때 적은
            <br />
            전화번호를 알려 주세요
          </Question>
          <Question active={step === "name"} sub="신청할 때 적은 이름과 같아야 해요">
            이름을 알려 주세요
          </Question>
        </div>
        <div className="flex flex-col">
          {/* 이름 칸: 0fr→1fr로 펼치되 내용을 아래에 붙여, 전화번호 칸 위에 붙은 채 함께 내려오게 한다(늘 DOM에, 닫혔을 때 inert) */}
          <div
            className={`grid transition-[grid-template-rows] duration-(--motion-reveal) ease-enter motion-reduce:transition-none ${step === "name" ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
          >
            <div className="flex min-h-0 flex-col justify-end overflow-hidden" inert={step !== "name"}>
              <div
                className={`shrink-0 pb-7 transition-opacity duration-(--motion-reveal) ease-enter ${step === "name" ? "" : "opacity-0"}`}
              >
                <Field id="applicant-name" label="이름">
                  <input
                    id="applicant-name"
                    ref={nameRef}
                    value={name}
                    onChange={(e) => setName(e.target.value.slice(0, NAME_MAX))}
                    placeholder="홍길동"
                    autoComplete="name"
                    enterKeyHint="next"
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
          </div>
          <Field id="applicant-phone" label="전화번호">
            <input
              id="applicant-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              enterKeyHint="next"
              placeholder="010-0000-0000"
              autoFocus={step === "phone"}
              value={formatPhone(digits)}
              onChange={(e) => {
                const d = phoneInputDigits(e.target.value);
                setDigits(d);
                // 전화번호 단계에서 11자리가 찬 순간에만 이름 단계로 넘긴다(이름 단계에서 고칠 땐 그대로)
                if (step === "phone" && d.length === PHONE_DIGITS && d !== digits && isValidPhone(normalizePhone(d))) toName();
              }}
              aria-invalid={digits.length === PHONE_DIGITS && !phoneValid}
              className={inputClass}
            />
          </Field>
        </div>
        {/* 키보드 위로 transform만 옮긴다(레이아웃 안 건드림). 키보드가 오르내릴 땐 시트 곡선으로, 스크롤 중엔 바로 */}
        <div
          className={`fixed inset-x-0 bottom-0 mx-auto w-full max-w-app transition-[transform,padding] duration-(--motion-sheet) ease-drawer motion-reduce:transition-none ${keyboard.inset ? "" : "px-gutter pb-[max(34px,env(safe-area-inset-bottom))]"}`}
          style={{ transform: `translateY(${-keyboard.inset}px)`, transitionDuration: keyboard.smooth ? undefined : "0s" }}
        >
          <button
            type="submit"
            disabled={!canNext}
            className={`flex h-14 w-full items-center justify-center lift-h bg-bg-button text-body-1-bold text-text-on-brand transition-opacity duration-(--motion-fast) ease-enter disabled:opacity-40 ${keyboard.inset ? "" : "rounded-lg"}`}
          >
            다음
          </button>
        </div>
      </form>

      <ConsentSheet open={sheetOpen} onClose={() => !pending && setSheetOpen(false)} agreed={agreed} setAgreed={setAgreed} pending={pending} submit={submit} />
      {/* --toast-bottom = "다음" 버튼 줄 높이(버튼 56 + 아래 34) + 간격. 버튼 줄을 바꾸면 같이 바꾼다 */}
      {toast && (
        <div className="contents [--toast-bottom:calc(56px+34px+var(--toast-gap))]">
          <Toast message={toast} onClose={clearToast} />
        </div>
      )}
    </Shell>
  );
}
