"use client";
// M-C-02 소모임 화면. 모임 머리(Card/Group Hero) → 함께 해요(고른 활동이 있을 때만) → 모임 게시판(칩 + Card/Group Post 무한 스크롤).
// 하단: 멤버는 가운데 FAB "글쓰기", 비멤버는 가입 바(가입 전 / 정원 마감 / 다시 가입 불가), 닫힌 모임은 읽기 전용 안내(Claude 결정).
// 상단 바: 모임장은 "모임 관리", 그 밖에는 ⋯ 모임 메뉴(모임 정보 보기 / 모임 신고하기 / 모임 나가기).
// 가입하기: SPECIES_REQUIRED면 "내 식물에 없음" 시트 → /plants/new?group=. 열면 touchGroup(멤버만 의미 있음).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconMore } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Dialog } from "@/components/ui/Dialog";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { BannerActivity } from "@/components/user/BannerActivity";
import { CardGroupHero } from "@/components/user/CardGroupHero";
import { Fab } from "@/components/user/Fab";
import { activityDateLabel } from "@/components/user/groupText";
import { NavBar } from "@/components/user/NavBar";
import { fixedBottomBarClass } from "@/components/user/pageShell";
import { ReportSheet } from "@/components/user/ReportSheet";
import { topBarIconAction, topBarTextActionStrong } from "@/components/user/TopBarTab";
import { useActivityApply } from "@/components/user/useActivityApply";
import { pageShell } from "@/components/user/pageShell";
import { joinGroup, leaveGroup, touchGroup } from "@/lib/server/actions/groups";
import { ERROR_MESSAGES, type ErrorCode, type GroupDetail, type GroupPostCard, type Page } from "@/types/contracts";
import { GroupBoardPosts } from "./GroupBoardPosts";
import { GroupMenuSheet, SpeciesRequiredSheet } from "./GroupSheets";

type Toasted = { message: string; action?: { label: string; onClick: () => void } };
type Props = { group: GroupDetail; boardId: string | null; posts: Page<GroupPostCard>; joined: boolean; joinError: string | null };

export function GroupView({ group, boardId, posts, joined, joinError }: Props) {
  const router = useRouter();
  const { id, me } = group;
  const isLeader = me.role === "leader";
  const isMember = me.role !== null;
  const closed = group.status === "closed";
  const full = group.memberCount >= group.capacity;
  const greetBoard = group.boards.find((b) => b.isGreeting);

  const [sheet, setSheet] = useState<"menu" | "species" | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [pending, setPending] = useState(false);
  const [activity, setActivity] = useState(group.activity);
  const joinedToast = (): Toasted => ({
    message: `${group.name}에 가입했어요`,
    action: { label: "가입인사 쓰기", onClick: () => router.push(`/groups/${id}/write${greetBoard ? `?board=${greetBoard.id}` : ""}`) },
  });
  // 식물 추가(가입 중)에서 돌아온 결과는 첫 토스트로 띄우고 주소에서 지운다(새로 고침 때 다시 뜨지 않게)
  const [toast, setToast, clearToast] = useToastState<Toasted>(() =>
    joined ? joinedToast() : joinError ? { message: ERROR_MESSAGES[joinError as ErrorCode] ?? "가입하지 못했어요" } : null,
  );
  const closeSheet = (which: typeof sheet) => setSheet((s) => (s === which ? null : s));

  useEffect(() => {
    if (joined || joinError) window.history.replaceState(null, "", `/groups/${id}${boardId ? `?board=${boardId}` : ""}`);
  }, [joined, joinError, id, boardId]);

  useEffect(() => {
    if (isMember) touchGroup(id).catch(() => null);
  }, [id, isMember]);

  const { apply, dialog: applyDialog } = useActivityApply((card) => {
    setActivity(card);
    router.refresh();
  });

  const join = async () => {
    if (pending) return;
    setPending(true);
    const r = await joinGroup(id).catch(() => null);
    setPending(false);
    if (r?.ok) {
      setToast(joinedToast());
      return router.refresh();
    }
    if (r?.code === "SPECIES_REQUIRED") return setSheet("species");
    setToast({ message: r?.message ?? "가입하지 못했어요. 다시 시도해 주세요" });
    if (r?.code === "GROUP_FULL") router.refresh();
  };

  const leave = async () => {
    setPending(true);
    const r = await leaveGroup(id).catch(() => null);
    setPending(false);
    setLeaving(false);
    setToast({ message: r?.ok ? "모임에서 나갔어요" : (r?.message ?? "나가지 못했어요. 다시 시도해 주세요") });
    if (r?.ok) router.refresh();
  };

  const boardHref = (b: string | null) => `/groups/${id}${b ? `?board=${b}` : ""}`;
  const writeHref = `/groups/${id}/write${boardId ? `?board=${boardId}` : ""}`;

  // 하단 영역 높이만큼 아래 여백과 토스트 위치를 바꾼다. 멤버는 FAB 윗변(--fab-bottom-bare + --fab-h = 72) 기준.
  // 닫힘(72/72)·비멤버(140/128)는 줄 높이(57/115)와 식으로 맞지 않아 값 그대로 둔다(REFACTOR U-05 보류, mj 확인)
  const bottom = closed ? "pb-[calc(72px+env(safe-area-inset-bottom))] [--toast-bottom:72px]" : isMember
    ? "pb-[calc(var(--fab-bottom-bare)+var(--fab-h)+var(--fab-end-gap)+env(safe-area-inset-bottom))] [--toast-bottom:calc(var(--fab-bottom-bare)+var(--fab-h)+var(--toast-gap))]"
    : "pb-[calc(140px+env(safe-area-inset-bottom))] [--toast-bottom:128px]";

  return (
    <div className={`${pageShell.subtle} ${bottom}`}>
      <NavBar
        title=""
        subtle
        backHref="/groups"
        action={
          isLeader ? (
            <Link href={`/groups/${id}/manage`} className={topBarTextActionStrong}>
              모임 관리
            </Link>
          ) : (
            <button type="button" aria-label="모임 메뉴" aria-haspopup="dialog" onClick={() => setSheet("menu")} className={topBarIconAction}>
              <IconMore className="size-6" />
            </button>
          )
        }
      />

      <main className="flex flex-col gap-7 pt-1">
        <div className="px-gutter-card">
          <CardGroupHero
            name={group.name}
            speciesName={group.species.name}
            intro={group.intro}
            coverUrl={group.coverUrl}
            daysTogether={group.daysTogether}
            memberCount={group.memberCount}
            isLeader={isLeader}
          />
        </div>

        {/* 닫힌 모임에는 "함께 해요"를 두지 않는다(mj 결정 D25) */}
        {activity && !closed && (
          <section className="flex flex-col gap-3 px-gutter-card" aria-label="함께 해요">
            <div className="flex items-center justify-between">
              <h2 className="text-title-3 text-text-primary">함께 해요</h2>
              <Link
                href={isLeader ? `/groups/${id}/manage/activity` : `/activities?group=${id}`}
                className="text-label-medium text-text-secondary"
              >
                {isLeader ? "바꾸기 ›" : "전체 보기 ›"}
              </Link>
            </div>
            <BannerActivity
              title={activity.title}
              dateLabel={activityDateLabel(activity.startsOn)}
              goingCount={activity.goingInGroup?.count ?? 0}
              goingAvatars={activity.goingInGroup?.avatars.map((a) => a.avatarUrl) ?? []}
              actionLabel={activity.appliedByMe ? "신청했어요" : "참여하기"}
              applied={activity.appliedByMe}
              onAction={() => apply(activity, isMember ? id : null)}
            />
          </section>
        )}

        <section className="flex flex-col gap-3" aria-label="모임 게시판">
          <h2 className="px-gutter-card text-title-3 text-text-primary">모임 게시판</h2>
          <div className="flex gap-2 overflow-x-auto px-gutter-card [scrollbar-width:none]">
            {[{ id: null, name: "전체" }, ...group.boards].map((b) => (
              <Chip
                key={b.id ?? "all"}
                selected={b.id === boardId}
                className={b.id === boardId ? "" : "bg-bg-default!"}
                onClick={() => router.replace(boardHref(b.id), { scroll: false })}
              >
                {b.name}
              </Chip>
            ))}
          </div>
          <GroupBoardPosts key={boardId ?? "all"} groupId={id} boardId={boardId} initial={posts} isLeader={isLeader} closed={closed} />
        </section>
      </main>

      {closed ? (
        <p className={`${fixedBottomBarClass} px-gutter pt-4 pb-[max(20px,env(safe-area-inset-bottom))] text-center text-label-regular text-text-secondary`}>
          닫힌 모임이에요. 글을 읽을 수만 있어요
        </p>
      ) : isMember ? (
        <Fab kind="글쓰기" href={writeHref} bare />
      ) : (
        <div className="fixed inset-x-0 bottom-0 z-(--z-bottom-bar) mx-auto flex max-w-app flex-col items-center gap-2 border-t border-border-default bg-bg-default px-gutter pt-3 pb-[max(20px,env(safe-area-inset-bottom))]">
          <p className="text-caption-1-regular text-text-tertiary">
            {me.banned ? ERROR_MESSAGES.GROUP_BANNED : full ? "자리가 나면 다시 가입할 수 있어요" : "가입하면 글을 쓰고 댓글을 달 수 있어요"}
          </p>
          <Button className="w-full" disabled={full || me.banned || pending} aria-busy={pending} onClick={join}>
            {full ? "정원이 찼어요" : "가입하기"} · 멤버 {group.memberCount}/{group.capacity}
          </Button>
        </div>
      )}

      <GroupMenuSheet
        open={sheet === "menu"}
        onClose={() => closeSheet("menu")}
        groupId={id}
        groupName={group.name}
        isMember={isMember}
        onReport={() => {
          setSheet(null);
          setReporting(true);
        }}
        onLeave={() => {
          setSheet(null);
          setLeaving(true);
        }}
      />

      <SpeciesRequiredSheet open={sheet === "species"} onClose={() => closeSheet("species")} groupId={id} species={group.species} />

      <Dialog
        open={leaving}
        onClose={() => !pending && setLeaving(false)}
        title={`${group.name}에서 나갈까요?`}
        body="내가 쓴 글과 댓글은 모임에 남아요."
        tone="destructive"
        pending={pending}
        confirm={{ label: "나가기", onClick: leave }}
      />
      <ReportSheet target={reporting ? { type: "group", id } : null} onClose={() => setReporting(false)} />
      {applyDialog}
      {toast && <Toast message={toast.message} action={toast.action} onClose={clearToast} />}
    </div>
  );
}
