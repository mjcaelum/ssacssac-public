"use client";
// Figma A-CT-04 (2020:2464). 홈 광고 배너: 왼쪽 목록(순서 바꾸기) + 오른쪽 수정 카드. 고른 배너는 ?id=(new면 추가).
// 순서는 시안의 끌어서 옮기기 대신 위/아래 버튼(누르면 바로 저장). 시안의 참여자 홈 미리보기는 수정 카드 아래에 둔다(입력값을 바로 보여 주려고).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconChevronDown, IconImage } from "@/components/icons";
import { Toggle } from "@/components/ui/Toggle";
import { AdBannerCard } from "@/components/user/AdBannerCarousel";
import { BANNER_IMAGE_MIN_SIDE, BANNER_LARGE_MAX, BANNER_SMALL_MAX } from "@/lib/domain/constants";
import type { BannerRow, BannerStatus } from "@/types/contracts";
import { AdminBadge } from "./AdminBadge";
import { AdminButton, adminButtonClass } from "./AdminButton";
import { ADMIN_CARD_CLASS, ADMIN_CARD_TIGHT_CLASS, AdminField } from "./AdminCard";
import { AdminConfirmDialog } from "./AdminConfirmDialog";
import { AdminListEmpty, AdminListHeading, AdminListPanel, AdminListTitle, AdminPlaceholder } from "./AdminListPanel";
import { AdminCount, AdminInput, AdminTextarea } from "./AdminInput";
import { AdminNotice } from "./AdminNotice";
import { bannerFieldErrors, bannerImageSizeError, type BannerField, type BannerFieldError } from "./banner-check";
import { PageHeader } from "./PageHeader";
import { deleteBanner, reorderBanners, saveBanner } from "./api";
import { shortDate } from "./format";
import { IMAGE_FILE_BUTTON_CLASS, useImageField } from "./image-upload";
import { SAVED, safely, useAdminAction } from "./useAdminAction";

const FORM_ID = "banner-form";
const status: Record<BannerStatus, { label: string; tone: "success" | "neutral" | "warning" }> = {
  live: { label: "노출 중", tone: "success" },
  scheduled: { label: "예정", tone: "neutral" },
  ended: { label: "기간 지남", tone: "neutral" },
  off: { label: "꺼짐", tone: "warning" },
};

const THUMB = 88; // 이미지 칸 한 변

function Thumb({ src, size, icon }: { src: string | null; size: number; icon: number }) {
  return (
    <div style={{ width: size, height: size }} className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-primitive-grey-200">
      {/* eslint-disable-next-line @next/next/no-img-element -- 업로드 직후 blob 미리보기와 서명 URL */}
      {src ? <img src={src} alt="" className="size-full object-cover" /> : <IconImage style={{ width: icon, height: icon }} className="text-icon-subtle" aria-hidden />}
    </div>
  );
}

export function BannersView({ banners, selectedId }: { banners: BannerRow[]; selectedId: string | null }) {
  const router = useRouter();
  const isNew = selectedId === "new";
  const selected = isNew ? null : (banners.find((b) => b.id === selectedId) ?? banners[0] ?? null);
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null); // 새 배너를 막 저장했으면 편집기가 다시 그려져도 "저장했어요"를 유지
  // 다른 배너·새 배너를 고르면 표시를 지운다(만든 배너로 돌아와도 "저장했어요"가 다시 뜨지 않게). 저장 순간(new → 새 id)에는 id가 createdId와 같아 남는다.
  const [prevSelectedId, setPrevSelectedId] = useState(selectedId);
  if (prevSelectedId !== selectedId) {
    setPrevSelectedId(selectedId);
    if (createdId !== selectedId) setCreatedId(null);
  }

  async function move(i: number, d: -1 | 1) {
    const ids = banners.map((b) => b.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    setMoving(true);
    const res = await safely(() => reorderBanners(ids));
    setMoving(false);
    // 실패해도 목록을 다시 불러온다(다른 탭에서 배너가 바뀌었으면 낡은 목록이 계속 같은 오류를 내므로)
    setError(res.ok ? null : "순서를 바꾸지 못했어요. 다른 곳에서 배너가 바뀌었을 수 있어 목록을 새로 불러왔어요. 다시 눌러 주세요.");
    router.refresh();
  }

  return (
    <>
      <PageHeader
        title="홈 광고 배너"
        description="참여자 홈의 서울환경연합 광고 배너에 나와요. 시즌과 관계없이 항상 보여요. 여러 개면 위에서부터 순서대로 보여요."
        action={
          <>
            <Link href="/admin/banners?id=new" className={adminButtonClass("secondary", "m")}>
              배너 추가
            </Link>
            {(selected || isNew) && (
              <AdminButton type="submit" form={FORM_ID}>
                저장
              </AdminButton>
            )}
          </>
        }
      />
      {error && <AdminNotice tone="danger">{error}</AdminNotice>}
      <div className="flex items-start gap-5">
        <AdminListPanel label="배너 목록" width={400}>
          <AdminListHeading>배너 {banners.length}개</AdminListHeading>
          {banners.length === 0 && <AdminListEmpty>배너가 없어요</AdminListEmpty>}
          {banners.map((b, i) => {
            const on = b.id === selected?.id;
            const st = status[b.status];
            return (
              <div key={b.id} className={`flex items-center gap-1 rounded-card pr-2 ${on ? "bg-bg-brand-weak" : ""}`}>
                <Link href={`/admin/banners?id=${b.id}`} aria-current={on ? "true" : undefined} className="flex min-w-0 flex-1 items-center gap-3 rounded-card py-3 pl-3.5">
                  <Thumb src={b.imageUrl} size={44} icon={16} />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <AdminListTitle on={on}>{b.largeText}</AdminListTitle>
                    <span className="text-caption-1-regular text-text-tertiary">
                      {shortDate(b.startsOn)} ~ {shortDate(b.endsOn)}
                    </span>
                  </span>
                  <AdminBadge tone={st.tone}>{st.label}</AdminBadge>
                </Link>
                <div className="flex flex-col">
                  <button type="button" aria-label={`${b.largeText} 위로`} disabled={moving || i === 0} onClick={() => move(i, -1)} className="rounded-md p-1 text-icon-subtle enabled:hover:text-text-primary disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-border-brand">
                    <IconChevronDown className="size-4 rotate-180" aria-hidden />
                  </button>
                  <button type="button" aria-label={`${b.largeText} 아래로`} disabled={moving || i === banners.length - 1} onClick={() => move(i, 1)} className="rounded-md p-1 text-icon-subtle enabled:hover:text-text-primary disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-border-brand">
                    <IconChevronDown className="size-4" aria-hidden />
                  </button>
                </div>
              </div>
            );
          })}
        </AdminListPanel>
        <div className="min-w-0 flex-1">
          {selected || isNew ? (
            <BannerEditor key={selected?.id ?? "new"} row={selected} justCreated={!!selected && selected.id === createdId} onCreated={setCreatedId} />
          ) : (
            <AdminPlaceholder>배너 추가를 눌러 첫 배너를 만들어 주세요.</AdminPlaceholder>
          )}
        </div>
      </div>
    </>
  );
}

function BannerEditor({ row, justCreated, onCreated }: { row: BannerRow | null; justCreated: boolean; onCreated: (id: string) => void }) {
  const router = useRouter();
  const [smallText, setSmall] = useState(row?.smallText ?? "");
  const [largeText, setLarge] = useState(row?.largeText ?? "");
  const [enabled, setEnabled] = useState(row?.enabled ?? true);
  // 저장과 삭제가 pending을 같이 쓴다(저장 중에 삭제, 삭제 중에 저장이 안 눌리게)
  const { pending, error, done, setError, setDone, run } = useAdminAction(justCreated ? SAVED : null);
  const { imagePath, preview, uploading, onFile } = useImageField("banner", { path: row?.imagePath ?? null, url: row?.imageUrl ?? null }, setError, bannerImageSizeError);
  const [problems, setProblems] = useState<BannerFieldError[]>([]);
  const bad = (f: BannerField) => problems.some((p) => p.field === f) || undefined;
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || uploading) return; // 저장 단추가 머리글에 있어 disabled 대신 여기서 막는다
    const f = new FormData(e.currentTarget);
    const input = {
      id: row?.id,
      imagePath: imagePath ?? "",
      smallText: smallText.trim(),
      largeText: largeText.trim(),
      linkUrl: String(f.get("linkUrl")).trim(),
      startsOn: String(f.get("startsOn")),
      endsOn: String(f.get("endsOn")),
      enabled,
    };
    const found = bannerFieldErrors(input); // 서버와 같은 스키마
    setProblems(found);
    setDone(null);
    if (found.length) return setError(null);
    const res = await run(() => saveBanner(input), { done: SAVED });
    if (!res) return;
    if (!row) onCreated(res.id);
    if (!row) router.replace(`/admin/banners?id=${res.id}`);
    router.refresh();
  }

  async function onDelete() {
    if (!row) return;
    const res = await run(() => deleteBanner(row.id), { onFail: setDeleteError });
    if (!res) return;
    setConfirmDelete(false);
    router.replace("/admin/banners");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <form id={FORM_ID} noValidate onSubmit={onSubmit} onChange={() => setDone(null)} className={ADMIN_CARD_TIGHT_CLASS}>
        <h2 className="text-title-3 text-text-primary">{row ? "배너 수정" : "새 배너"}</h2>
        {error && <AdminNotice tone="danger">{error}</AdminNotice>}
        {problems.length > 0 && (
          <AdminNotice tone="danger">
            <span className="flex flex-col gap-0.5">
              <span>저장하지 못했어요. 아래 항목을 고쳐 주세요.</span>
              {problems.map((p) => (
                <span key={p.field}>· {p.message}</span>
              ))}
            </span>
          </AdminNotice>
        )}
        {done && <AdminNotice icon="check">{done}</AdminNotice>}
        <AdminField label="이미지" hint={`정사각형, 최소 ${BANNER_IMAGE_MIN_SIDE}px`}>
          <div className="flex items-center gap-3">
            <div style={{ width: THUMB, height: THUMB }} className="shrink-0 [&>div]:rounded-xl">
              <Thumb src={preview} size={THUMB} icon={22} />
            </div>
            <label className={IMAGE_FILE_BUTTON_CLASS}>
              {uploading ? "올리는 중…" : imagePath ? "이미지 바꾸기" : "이미지 올리기"}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} aria-invalid={bad("image")} disabled={uploading} className="sr-only" />
            </label>
          </div>
        </AdminField>
        <AdminField label="작은 문구" htmlFor="bn-small">
          <AdminInput id="bn-small" aria-invalid={bad("small")} required maxLength={BANNER_SMALL_MAX} value={smallText} onChange={(e) => setSmall(e.target.value)} placeholder="서울환경연합 캠페인" />
          <p className="text-right text-caption-1-regular text-text-tertiary"><AdminCount n={smallText.length} max={BANNER_SMALL_MAX} /></p>
        </AdminField>
        <AdminField label="큰 문구" htmlFor="bn-large">
          <AdminTextarea id="bn-large" aria-invalid={bad("large")} required maxLength={BANNER_LARGE_MAX} value={largeText} onChange={(e) => setLarge(e.target.value)} placeholder="일회용 컵 대신 텀블러, 이번 주말 함께해요" />
          <p className="text-right text-caption-1-regular text-text-tertiary"><AdminCount n={largeText.length} max={BANNER_LARGE_MAX} /></p>
        </AdminField>
        <AdminField label="링크" htmlFor="bn-link" hint="http:// 또는 https://로 시작해요">
          <AdminInput id="bn-link" aria-invalid={bad("link")} name="linkUrl" type="url" required pattern="https?://.+" defaultValue={row?.linkUrl ?? ""} placeholder="https://kfem.or.kr/..." />
        </AdminField>
        <AdminField label="노출 기간" htmlFor="bn-start">
          <div className="flex items-center gap-2">
            <AdminInput id="bn-start" aria-invalid={bad("start")} name="startsOn" type="date" required defaultValue={row?.startsOn ?? ""} aria-label="노출 시작일" />
            <span className="text-text-tertiary">~</span>
            <AdminInput name="endsOn" aria-invalid={bad("end")} type="date" required defaultValue={row?.endsOn ?? ""} aria-label="노출 종료일" />
          </div>
        </AdminField>
        <AdminField label="노출">
          <div className="flex items-center gap-2.5 pt-0.5">
            <Toggle checked={enabled} onCheckedChange={setEnabled} aria-labelledby="bn-enabled" />
            <span id="bn-enabled" className="text-body-2-medium text-text-primary">
              기간 안에 홈에 보여 주기
            </span>
          </div>
        </AdminField>
      </form>
      <section className={ADMIN_CARD_CLASS}>
        <p className="text-label-medium text-text-tertiary">참여자 홈 미리보기</p>
        <div className="w-[343px] max-w-full">
          <AdBannerCard smallText={smallText || "작은 문구"} largeText={largeText || "큰 문구"} imageUrl={preview ?? ""} />
        </div>
      </section>
      {row && (
        <div>
          <AdminButton variant="dangerOutline" size="s" onClick={() => { setDeleteError(null); setConfirmDelete(true); }}>
            배너 삭제
          </AdminButton>
        </div>
      )}
      <AdminConfirmDialog open={confirmDelete} onClose={() => setConfirmDelete(false)} title="배너를 삭제할까요?" error={deleteError} pending={pending} confirmLabel="삭제하기" onConfirm={onDelete}>
        <p className="text-body-2-regular text-text-secondary">
          &quot;{row?.largeText}&quot; 배너가 홈에서 사라지고, 되돌릴 수 없어요. 잠시 감추려면 &quot;기간 안에 홈에 보여 주기&quot;를 끄세요.
        </p>
      </AdminConfirmDialog>
    </div>
  );
}
