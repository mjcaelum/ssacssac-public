"use client";
// Figma A-FD-01 (2020:2727). 피드 관리: 게시물·댓글 탭, 검색, 삭제(확인 팝업). 탭·검색어·커서는 주소에 둔다.
// 댓글 탭은 시안이 없어 게시물 탭과 같은 표 꼴로 만들었다.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconImage } from "@/components/icons";
import type { AdminCommentRow, AdminPostRow, Page } from "@/types/contracts";
import { AdminBadge } from "./AdminBadge";
import { AdminButton } from "./AdminButton";
import { AdminConfirmDialog } from "./AdminConfirmDialog";
import { CursorPager } from "./CursorPager";
import { AdminNotice } from "./AdminNotice";
import { AdminSegment } from "./AdminSegment";
import { AdminSegmentLink } from "./AdminSegmentItem";
import { AdminEmptyRow, AdminTable, AdminTd, AdminTh } from "./AdminTable";
import { AdminToolbar } from "./AdminToolbar";
import { PageHeader } from "./PageHeader";
import { adminDeleteComment, adminDeletePost, adminSetPostHidden } from "./api";
import { seoulShortDate } from "./format";
import { adminHref } from "./href";
import { useAdminAction } from "./useAdminAction";

type Props = (
  | { tab: "posts" | "reports"; data: Page<AdminPostRow> }
  | { tab: "comments"; data: Page<AdminCommentRow> }
) & { q: string; cursor?: string; reportTotal: number };
type Target = { kind: "post" | "comment"; id: string; author: string; body: string };

const PREVIEW_CHARS = 40; // 표에 보이는 본문 앞부분 글자 수
const preview = (s: string) => (s.length > PREVIEW_CHARS ? `${s.slice(0, PREVIEW_CHARS)}…` : s);

export function FeedAdminView(props: Props) {
  const { tab, q, cursor, reportTotal } = props;
  const router = useRouter();
  const [target, setTarget] = useState<Target | null>(null);
  const { pending, error, done, setError, setDone, run } = useAdminAction();

  const href = (n: { tab?: string; cursor?: string }) => {
    const t = n.tab ?? tab;
    return adminHref("/admin/feed", { tab: t === "comments" || t === "reports" ? t : null, q, cursor: n.cursor });
  };

  async function remove() {
    if (!target || pending) return;
    const res = await run(() => (target.kind === "post" ? adminDeletePost : adminDeleteComment)(target.id), {
      done: target.kind === "post" ? "게시물을 삭제했어요." : "댓글을 삭제했어요.",
      clearErrorOnOk: false,
    });
    if (!res) return;
    setTarget(null);
    router.refresh();
  }
  const close = () => {
    if (pending) return;
    setTarget(null);
    setError(null);
  };
  const ask = (t: Target) => {
    setError(null);
    setDone(null);
    setTarget(t);
  };

  async function toggleHidden(r: AdminPostRow) {
    if (pending) return;
    const res = await run(() => adminSetPostHidden(r.id, !r.hiddenAt), {
      start: "both",
      done: r.hiddenAt ? "숨김을 풀었어요." : "게시물을 숨겼어요. 피드·검색·홈에서 빠져요.",
    });
    if (!res) return;
    router.refresh();
  }

  const empty = q ? "찾는 글이 없어요" : tab === "reports" ? "신고된 게시물이 없어요" : tab === "posts" ? "게시물이 없어요" : "댓글이 없어요";

  return (
    <>
      <PageHeader title="피드 관리" description="공개 게시물과 댓글을 살피고, 문제가 있으면 숨기거나 삭제해요. 신고된 기록은 신고 탭에 모여요" />
      {done && <AdminNotice icon="check">{done}</AdminNotice>}
      {error && !target && <AdminNotice tone="danger">{error}</AdminNotice>}
      <AdminToolbar action="/admin/feed" hidden={{ tab: tab !== "posts" ? tab : null }} q={q} placeholder="작성자 또는 내용" ariaLabel="작성자 또는 내용 검색">
        <AdminSegment label="피드 관리 탭">
          <AdminSegmentLink href={href({ tab: "posts" })} active={tab === "posts"}>
            게시물
          </AdminSegmentLink>
          <AdminSegmentLink href={href({ tab: "comments" })} active={tab === "comments"}>
            댓글
          </AdminSegmentLink>
          <AdminSegmentLink href={href({ tab: "reports" })} active={tab === "reports"}>
            신고{reportTotal > 0 ? ` ${reportTotal}` : ""}
          </AdminSegmentLink>
        </AdminSegment>
      </AdminToolbar>

      {props.tab !== "comments" ? (
        <AdminTable caption={tab === "reports" ? "신고된 게시물 목록" : "게시물 목록"}>
          <thead>
            <tr>
              <AdminTh className="w-[72px]" srLabel="사진" />
              <AdminTh className="w-[150px]">작성자</AdminTh>
              <AdminTh>내용</AdminTh>
              <AdminTh className="w-[150px]">{tab === "reports" ? "신고" : "씨앗의 숲 태그"}</AdminTh>
              <AdminTh className="w-[120px]">응원 · 댓글</AdminTh>
              <AdminTh className="w-[90px]">작성일</AdminTh>
              <AdminTh className="w-[190px]" srLabel="숨기기 · 삭제" />
            </tr>
          </thead>
          <tbody>
            {props.data.items.length === 0 && (
              <AdminEmptyRow cols={7}>{empty}</AdminEmptyRow>
            )}
            {props.data.items.map((r) => (
              <tr key={r.id}>
                <AdminTd className="h-[68px]">
                  <div className="flex size-11 items-center justify-center overflow-hidden rounded-lg bg-primitive-grey-200">
                    {/* eslint-disable-next-line @next/next/no-img-element -- 서명 URL 썸네일 */}
                    {r.photoUrl ? <img src={r.photoUrl} alt="" className="size-full object-cover" /> : <IconImage className="size-4 text-icon-subtle" aria-hidden />}
                  </div>
                </AdminTd>
                <AdminTd className="truncate">{r.author.nickname}</AdminTd>
                <AdminTd>
                  <div className="flex items-center gap-2">
                    {r.isPrivate && <AdminBadge tone="neutral">나만 보기</AdminBadge>}
                    <span className="line-clamp-2 min-w-0">{r.body}</span>
                  </div>
                </AdminTd>
                <AdminTd>
                  {tab === "reports" ? (
                    r.hiddenAt ? <AdminBadge>숨김</AdminBadge> : <AdminBadge tone="danger">신고 {r.reportCount}건</AdminBadge>
                  ) : r.hiddenAt ? (
                    <AdminBadge>숨김</AdminBadge>
                  ) : r.seedTag ? (
                    <AdminBadge tone={r.seedTag.tone === "active" ? "success" : "neutral"}>
                      {r.seedTag.seasonNumber}기{r.seedTag.week ? ` · ${r.seedTag.week}주차` : ""}
                    </AdminBadge>
                  ) : (
                    "-"
                  )}
                </AdminTd>
                <AdminTd>
                  {r.cheerCount} · {r.commentCount}
                </AdminTd>
                <AdminTd>{seoulShortDate(r.createdAt)}</AdminTd>
                <AdminTd className="whitespace-nowrap">
                  <div className="flex gap-2">
                    <AdminButton variant="secondary" size="s" disabled={pending} aria-label={`${r.author.nickname}의 게시물 ${r.hiddenAt ? "숨김 풀기" : "숨기기"}`} onClick={() => toggleHidden(r)}>
                      {r.hiddenAt ? "숨김 풀기" : "숨기기"}
                    </AdminButton>
                    <AdminButton variant="dangerOutline" size="s" aria-label={`${r.author.nickname}의 게시물 삭제`} onClick={() => ask({ kind: "post", id: r.id, author: r.author.nickname, body: r.body })}>
                      삭제
                    </AdminButton>
                  </div>
                </AdminTd>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      ) : (
        <AdminTable caption="댓글 목록">
          <thead>
            <tr>
              <AdminTh className="w-[150px]">작성자</AdminTh>
              <AdminTh>내용</AdminTh>
              <AdminTh className="w-[90px]">작성일</AdminTh>
              <AdminTh className="w-[90px]" srLabel="삭제" />
            </tr>
          </thead>
          <tbody>
            {props.data.items.length === 0 && (
              <AdminEmptyRow cols={4}>{empty}</AdminEmptyRow>
            )}
            {props.data.items.map((r) => (
              <tr key={r.id}>
                <AdminTd className="truncate">{r.author.nickname}</AdminTd>
                <AdminTd>
                  <span className="line-clamp-2">{r.body}</span>
                </AdminTd>
                <AdminTd>{seoulShortDate(r.createdAt)}</AdminTd>
                <AdminTd>
                  <AdminButton variant="dangerOutline" size="s" aria-label={`${r.author.nickname}의 댓글 삭제`} onClick={() => ask({ kind: "comment", id: r.id, author: r.author.nickname, body: r.body })}>
                    삭제
                  </AdminButton>
                </AdminTd>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      )}

      <CursorPager first={cursor ? href({}) : undefined} next={props.data.nextCursor ? href({ cursor: props.data.nextCursor }) : undefined} />

      <AdminConfirmDialog
        open={target !== null}
        onClose={close}
        title={target?.kind === "comment" ? "댓글을 삭제할까요?" : "게시물을 삭제할까요?"}
        error={error}
        pending={pending}
        confirmLabel={pending ? "삭제 중…" : "삭제"}
        onConfirm={remove}
      >
        {target && (
          <>
            <p className="text-body-2-regular text-text-secondary">
              {target.kind === "post" ? "댓글·응원·신고도 함께 삭제되고 되돌릴 수 없어요." : "삭제하면 되돌릴 수 없어요."}
            </p>
            <div className="mt-3 rounded-lg bg-bg-subtle px-3.5 py-3">
              <p className="text-label-bold text-text-primary">{target.author}</p>
              <p className="mt-0.5 break-words text-body-2-regular text-text-secondary">{preview(target.body)}</p>
            </div>
          </>
        )}
      </AdminConfirmDialog>
    </>
  );
}
