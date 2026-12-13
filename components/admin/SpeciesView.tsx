// Figma A-CT-03 (2019:2487). 식물 정보: 왼쪽 목록 + 오른쪽 수정 카드. 고른 식물·탭·검색·쪽은 주소(?id=&filter=&q=&page=)에 둔다.
// 서버 컴포넌트다. 훅을 쓰는 수정 카드(SpeciesForm)만 클라이언트로 내려간다.
import Link from "next/link";
import type { SpeciesFilter, SpeciesList, SpeciesRow } from "@/types/contracts";
import { AdminBadge } from "./AdminBadge";
import { AdminButton, adminButtonClass } from "./AdminButton";
import { AdminListEmpty, AdminListHeading, AdminListPanel, AdminListTitle, AdminPlaceholder } from "./AdminListPanel";
import { AdminSegment } from "./AdminSegment";
import { AdminSegmentLink } from "./AdminSegmentItem";
import { AdminToolbar } from "./AdminToolbar";
import { PageHeader } from "./PageHeader";
import { SpeciesForm } from "./SpeciesForm";
import { lastPageOf } from "./format";
import { adminHref } from "./href";

const FORM_ID = "species-form";

type Props = { data: SpeciesList; filter: SpeciesFilter; q: string; page: number; selectedId: string | null; created: boolean };

const sub = (r: SpeciesRow) => (r.seedSeasonNumbers.length ? `${r.seedSeasonNumbers[0]}기 씨앗` : r.source === "public" ? "공공 식물 정보" : "직접 추가");

export function SpeciesView({ data, filter, q, page, selectedId, created }: Props) {
  const isNew = selectedId === "new";
  const selected = isNew ? null : selectedId ? (data.rows.find((r) => r.id === selectedId) ?? null) : (data.rows[0] ?? null);
  const href = (n: { id?: string | null; filter?: SpeciesFilter; page?: number }) => {
    const f = n.filter ?? filter;
    return adminHref("/admin/species", { filter: f !== "all" ? f : null, q, page: n.page && n.page > 1 ? n.page : undefined, id: n.id });
  };
  const lastPage = lastPageOf(data.total);

  return (
    <>
      <PageHeader
        title="식물 정보"
        description="모든 시즌 공통 · 참여자 식물 추가, 물 주기, 기온 안내, 싹싹레터 0주차에 쓰여요"
        action={
          <>
            <Link href={href({ id: "new" })} className={adminButtonClass("secondary", "m")}>
              식물 추가
            </Link>
            {(selected || isNew) && (
              <AdminButton type="submit" form={FORM_ID}>
                저장
              </AdminButton>
            )}
          </>
        }
      />
      <AdminToolbar action="/admin/species" hidden={{ filter: filter !== "all" ? filter : null }} q={q} placeholder="식물 이름 검색" ariaLabel="식물 이름 검색">
        <AdminSegment label="식물 종류">
          <AdminSegmentLink href={href({ filter: "all" })} active={filter === "all"}>
            전체
          </AdminSegmentLink>
          <AdminSegmentLink href={href({ filter: "seed" })} active={filter === "seed"}>
            씨앗의 숲 씨앗
          </AdminSegmentLink>
          <AdminSegmentLink href={href({ filter: "admin" })} active={filter === "admin"}>
            직접 추가
          </AdminSegmentLink>
        </AdminSegment>
      </AdminToolbar>
      <div className="flex items-start gap-5">
        <AdminListPanel label="식물 목록" width={300}>
          <AdminListHeading>식물 {data.total}종</AdminListHeading>
          {data.rows.length === 0 && <AdminListEmpty>{q ? "찾는 식물이 없어요" : "식물이 없어요"}</AdminListEmpty>}
          {data.rows.map((r) => {
            const on = r.id === selected?.id;
            const seed = r.seedSeasonNumbers.length > 0;
            return (
              <Link key={r.id} href={href({ id: r.id, page })} aria-current={on ? "true" : undefined} className={`flex items-center gap-2 rounded-card px-3.5 py-3 ${on ? "bg-bg-brand-weak" : ""}`}>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <AdminListTitle on={on}>{r.name}</AdminListTitle>
                  <span className="text-caption-1-regular text-text-tertiary">{sub(r)}</span>
                </span>
                <AdminBadge tone={seed ? "success" : r.source === "public" ? "neutral" : "warning"}>{seed ? "씨앗의 숲" : r.source === "public" ? "공공" : "직접"}</AdminBadge>
              </Link>
            );
          })}
          {lastPage > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2 text-label-medium text-text-secondary">
              {page > 1 && <Link href={href({ page: page - 1 })}>이전</Link>}
              <span>
                {page} / {lastPage}
              </span>
              {page < lastPage && <Link href={href({ page: page + 1 })}>다음</Link>}
            </div>
          )}
        </AdminListPanel>
        <div className="min-w-0 flex-1">
          {selected || isNew ? (
            <SpeciesForm key={selected?.id ?? "new"} formId={FORM_ID} row={selected} justCreated={!!selected && created} />
          ) : (
            <AdminPlaceholder>왼쪽에서 식물을 고르거나 식물 추가를 눌러 주세요.</AdminPlaceholder>
          )}
        </div>
      </div>
    </>
  );
}
