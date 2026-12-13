"use client";
// M-ST-01 설정: 계정(닉네임 시트 2100:14454, 카카오 연결됨) · 날씨(우리 동네 시트 2097:14057) · 도움말·정보(문의 2120:4377, 약관, 버전) ·
// 계정 관리(로그아웃 확인 2097:13607, 회원 탈퇴 확인 2097:13660). 맨 아래 식물 정보 출처(mj 결정). 알림(푸시 받기 두 개)은 앱(Capacitor) 안에서만 그린다.
// 탈퇴는 되돌릴 수 없어 확인 팝업을 거치고, 처리 중에는 버튼을 막는다.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { IconChevronRight } from "@/components/icons";
import { Dialog } from "@/components/ui/Dialog";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { Toggle } from "@/components/ui/Toggle";
import { ContactButton } from "@/components/user/ContactButton";
import { NavBar } from "@/components/user/NavBar";
import { PUSH_TOKEN_KEY } from "@/components/user/PushRegistrar";
import { pageShell } from "@/components/user/pageShell";
import { deleteAccount, signOut } from "@/lib/server/actions/account";
import { setFirstMission } from "@/lib/server/actions/mission";
import { setPushPrefs } from "@/lib/server/actions/push";
import type { SettingsData } from "@/types/contracts";
import { NicknameSheet } from "./NicknameSheet";
import { RegionSheet } from "./RegionSheet";

const APPLICANT_STATUS_TEXT: Record<SettingsData["applicantStatus"], string> = { linked: "연결됨", pending: "확인 중", none: "연결하기" };

const rowClass = "flex h-[54px] w-full items-center gap-2 px-5 text-left";

/** Figma Settings/Row (2087:12347): 이름 · 값 · › */
function RowBody({ label, value, chevron = true, danger = false }: { label: string; value?: string; chevron?: boolean; danger?: boolean }) {
  return (
    <>
      <span className={`flex-1 text-body-1-medium ${danger ? "text-text-danger" : "text-text-primary"}`}>{label}</span>
      {value && <span className="truncate text-body-2-regular text-text-tertiary">{value}</span>}
      {chevron && <IconChevronRight className="size-[18px] shrink-0 text-icon-subtle" />}
    </>
  );
}

/** 카드 묶음. 줄 사이 구분선은 양옆 16px 들여서 */
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-caption-1-medium text-text-tertiary">{title}</h2>
      <div className="flex flex-col overflow-hidden rounded-card bg-bg-default [&>*]:relative [&>*+*]:before:absolute [&>*+*]:before:inset-x-4 [&>*+*]:before:top-0 [&>*+*]:before:h-px [&>*+*]:before:bg-border-default">
        {children}
      </div>
    </section>
  );
}

export function SettingsView({ settings }: { settings: SettingsData }) {
  const router = useRouter();
  const [nickname, setNickname] = useState(settings.nickname);
  const [region, setRegion] = useState(settings.region);
  const [open, setOpen] = useState<"nickname" | "region" | "logout" | "delete" | null>(null);
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();
  const [push, setPush] = useState(settings.push);
  const [native, setNative] = useState(false); // 앱 안에서만 알림 묶음을 그린다
  const [permDenied, setPermDenied] = useState(false);
  useEffect(() => {
    (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;
      setNative(true);
      if (!Capacitor.isPluginAvailable("FirebaseMessaging")) return; // 옛 앱
      const { FirebaseMessaging } = await import("@capacitor-firebase/messaging");
      setPermDenied((await FirebaseMessaging.checkPermissions()).receive === "denied");
    })().catch(() => {});
  }, []);
  // 시트·팝업이 닫힐 때 오는 close 이벤트가 다른 것을 닫지 않게, 자기 것이 열려 있을 때만 닫는다
  const close = (which: typeof open) => () => setOpen((s) => (s === which ? null : s));

  const onLogout = async () => {
    setPending(true);
    try {
      const pushToken = localStorage.getItem(PUSH_TOKEN_KEY);
      localStorage.removeItem(PUSH_TOKEN_KEY); // 성공하면 서버가 바로 /login으로 보내 이 줄 뒤가 실행되지 않을 수 있어 미리 지운다
      try {
        await signOut(pushToken); // 서버가 /login으로 보낸다
      } catch (e) {
        if (pushToken) localStorage.setItem(PUSH_TOKEN_KEY, pushToken);
        throw e;
      }
    } catch {
      setPending(false);
      setToast("로그아웃하지 못했어요. 다시 시도해 주세요");
    }
  };

  // 화면 값을 먼저 바꾸고 저장한다. 실패하면 되돌린다
  const onPush = async (key: "water" | "delivery", value: boolean) => {
    setPush((p) => ({ ...p, [key]: value }));
    const r = await setPushPrefs({ [key]: value }).catch(() => null);
    if (r?.ok) return;
    setPush((p) => ({ ...p, [key]: !value }));
    setToast("설정을 바꾸지 못했어요. 다시 시도해 주세요");
  };

  const onDelete = async () => {
    setPending(true);
    const r = await deleteAccount().catch(() => null);
    if (r?.ok) return router.replace("/login");
    setPending(false);
    setOpen(null);
    setToast(r?.message ?? "탈퇴하지 못했어요. 다시 시도해 주세요");
  };

  return (
    <div className={pageShell.subtle}>
      <NavBar title="설정" />
      <main className="flex flex-col gap-6 px-gutter-card pt-3 pb-[max(40px,env(safe-area-inset-bottom))]">
        <Group title="계정">
          <button type="button" aria-haspopup="dialog" className={rowClass} onClick={() => setOpen("nickname")}>
            <RowBody label="닉네임" value={nickname} />
          </button>
          <div className={rowClass}>
            <RowBody label="카카오 계정" value="연결됨" chevron={false} />
          </div>
          <Link href="/welcome/applicant?from=settings" className={rowClass}>
            <RowBody label="씨앗의 숲 신청" value={APPLICANT_STATUS_TEXT[settings.applicantStatus]} />
          </Link>
        </Group>
        <Group title="날씨">
          <button type="button" aria-haspopup="dialog" className={rowClass} onClick={() => setOpen("region")}>
            <RowBody label="우리 동네" value={region?.label ?? "고르지 않음"} />
          </button>
        </Group>
        {native && (
          <div className="flex flex-col gap-2">
            <Group title="알림">
              {([["water", "물 주는 날 알림"], ["delivery", "배송 알림"]] as const).map(([key, label]) => (
                <div key={key} className={rowClass}>
                  <span className="flex-1 text-body-1-medium text-text-primary">{label}</span>
                  <Toggle aria-label={label} checked={push[key]} onCheckedChange={(v) => void onPush(key, v)} />
                </div>
              ))}
            </Group>
            {permDenied && <p className="px-1 text-caption-2-medium text-text-tertiary">휴대폰 설정에서 알림을 켜 주세요</p>}
          </div>
        )}
        <Group title="도움말·정보">
          <ContactButton contact={settings.contact} className={rowClass}>
            <RowBody label="씨앗의 숲 문의하기" />
          </ContactButton>
          {/* 첫 미션 카드를 다시 펼친 채로 보이게 하고 홈으로(FM spec 8.4). 축하를 본 뒤면 4/4 카드가 다시 보인다 */}
          <button
            type="button"
            className={rowClass}
            onClick={async () => {
              await setFirstMission({ hidden: false, collapsed: false }).catch(() => null);
              router.replace("/home");
            }}
          >
            <RowBody label="첫 미션 다시 보기" />
          </button>
          {settings.termsUrl && (
            <a href={settings.termsUrl} target="_blank" rel="noopener noreferrer" className={rowClass}>
              <RowBody label="이용약관" />
            </a>
          )}
          {settings.privacyUrl && (
            <a href={settings.privacyUrl} target="_blank" rel="noopener noreferrer" className={rowClass}>
              <RowBody label="개인정보 처리방침" />
            </a>
          )}
          <div className={rowClass}>
            <RowBody label="버전" value={settings.version} chevron={false} />
          </div>
        </Group>
        <Group title="계정 관리">
          <button type="button" aria-haspopup="dialog" className={rowClass} onClick={() => setOpen("logout")}>
            <RowBody label="로그아웃" />
          </button>
          <button type="button" aria-haspopup="dialog" className={rowClass} onClick={() => setOpen("delete")}>
            <RowBody label="회원 탈퇴" chevron={false} danger />
          </button>
        </Group>
        <p className="px-1 text-caption-2-medium text-text-tertiary">식물 정보 출처: 농촌진흥청 농사로</p>
      </main>

      <NicknameSheet
        open={open === "nickname"}
        onClose={close("nickname")}
        current={nickname}
        onSaved={(v) => {
          setNickname(v);
          setOpen(null);
        }}
      />
      <RegionSheet
        open={open === "region"}
        onClose={close("region")}
        current={region}
        onSaved={(r) => {
          setRegion(r);
          setOpen(null);
        }}
      />
      <Dialog
        open={open === "logout"}
        onClose={close("logout")}
        title="로그아웃할까요?"
        body={
          <>
            카카오로 다시 로그인하면
            <br />
            이어서 쓸 수 있어요.
          </>
        }
        pending={pending}
        confirm={{ label: "로그아웃", onClick: onLogout }}
      />
      <Dialog
        open={open === "delete"}
        onClose={close("delete")}
        title="정말 탈퇴할까요?"
        // 설정 데이터에 모임장 여부가 없어 모임장 안내는 늘 보인다(mj 결정 D24)
        body={
          <>
            내 게시물, 댓글, 식물 기록이 모두 지워지고 되돌릴 수 없어요.
            <br />
            모임장인 모임은 가장 먼저 가입한 멤버에게 넘어가고, 다른 멤버가 없으면 지워져요.
          </>
        }
        tone="destructive"
        pending={pending}
        confirm={{ label: pending ? "탈퇴하는 중" : "탈퇴", onClick: onDelete }}
      />
      {toast && <Toast message={toast} onClose={clearToast} />}
    </div>
  );
}
