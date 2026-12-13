"use client";
// 알림 목록: "오늘" / "이전 알림" 묶음(서울 날짜), 안 읽은 알림은 연한 초록 칸·진한 글자(List/Notification 안읽음).
// 화면을 열면 markNotificationsRead(홈 종 점이 사라짐). 지금 보이는 읽음 표시는 연 순간의 상태 그대로 둔다.
// 20개씩, 끝에 "더 보기".
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState } from "@/components/user/EmptyState";
import { monthDayKo } from "@/components/user/format";
import { NavBar } from "@/components/user/NavBar";
import { timeAgo } from "@/components/user/postText";
import { pageShell } from "@/components/user/pageShell";
import { GROUP_CLOSED_KEEP_DAYS } from "@/lib/domain/constants";
import { toSeoulDate, todaySeoul } from "@/lib/domain/dates";
import { DELIVERY_NOTICE_TEXT } from "@/lib/domain/delivery";
import { getNotifications, markNotificationsRead } from "@/lib/server/actions/notifications";
import type { NotificationItem, Page, Stage } from "@/types/contracts";

const STAGE: Record<Stage, { text: string; icon: string }> = {
  confirmed: { text: DELIVERY_NOTICE_TEXT.confirmed, icon: "check" },
  preparing: { text: DELIVERY_NOTICE_TEXT.preparing, icon: "notice" },
  shipped: { text: DELIVERY_NOTICE_TEXT.shipped, icon: "calendar" },
  received: { text: "씨앗을 받았어요", icon: "flower" },
};

function view(n: NotificationItem): { text: string; icon: string; href: string | null } {
  const post = n.postId ? `/posts/${n.postId}` : null;
  const who = n.actor?.nickname || "누군가";
  if (n.type === "comment") return { text: `${who}님이 내 기록에 댓글을 남겼어요: "${n.commentPreview ?? ""}"`, icon: "comment", href: post };
  if (n.type === "cheer") return { text: `${who}님이 내 기록을 응원했어요`, icon: "trophy", href: post };
  // 소모임 알림 4종(v1.6, 문구는 Claude 결정). 모임이 지워지면 알림도 같이 지워진다(group_id cascade)
  const group = n.groupId ? `/groups/${n.groupId}` : null;
  const groupPost = group && n.groupPostId ? `${group}/posts/${n.groupPostId}` : group;
  if (n.type === "group_comment") return { text: `${who}님이 내 모임 글에 댓글을 남겼어요: "${n.commentPreview ?? ""}"`, icon: "comment", href: groupPost };
  if (n.type === "group_cheer") return { text: `${who}님이 내 모임 글을 응원했어요`, icon: "trophy", href: groupPost };
  // 탈퇴로 넘겨받으면 actor가 없다(닉네임 없이 쓴다)
  if (n.type === "group_leader")
    return { text: n.actor ? `${who}님이 모임장을 넘겨줬어요. 이제 내가 모임장이에요` : "모임장을 넘겨받았어요. 이제 내가 모임장이에요", icon: "check", href: group };
  if (n.type === "group_closed") return { text: `가입한 모임이 닫혔어요. ${GROUP_CLOSED_KEEP_DAYS}일 뒤에 사라져요`, icon: "caution", href: group };
  const s = STAGE[n.stage ?? "confirmed"];
  return { ...s, href: "/delivery" };
}

function Row({ n, today }: { n: NotificationItem; today: boolean }) {
  const v = view(n);
  const body = (
    <>
      <span className={`flex size-12 shrink-0 items-center justify-center rounded-md ${n.read ? "bg-bg-elevated" : "bg-bg-brand-weak"}`}>
        <Image src={`/assets/icon3d/${v.icon}.png`} alt="" width={32} height={32} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={`break-words ${n.read ? "text-body-2-regular text-text-secondary" : "text-body-2-medium text-text-primary"}`}>
          {!n.read && <span className="sr-only">안 읽음, </span>}
          {v.text}
        </span>
        <span className="text-caption-1-regular text-text-tertiary" suppressHydrationWarning>
          {today ? timeAgo(n.at) : monthDayKo(toSeoulDate(n.at))}
        </span>
      </span>
    </>
  );
  return <li>{v.href ? <Link href={v.href} className="flex items-start gap-3 py-3">{body}</Link> : <div className="flex items-start gap-3 py-3">{body}</div>}</li>;
}

export function NotificationList({ initial }: { initial: Page<NotificationItem> }) {
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    markNotificationsRead().catch(() => {}); // 실패해도 목록은 그대로(다음에 열 때 다시 읽음 처리)
  }, []);

  const more = async () => {
    if (!cursor || loading) return;
    setLoading(true);
    try {
      const page = await getNotifications(cursor);
      setItems((prev) => [...prev, ...page.items.filter((n) => !prev.some((p) => p.id === n.id))]);
      setCursor(page.nextCursor);
    } finally {
      setLoading(false);
    }
  };

  const today = todaySeoul();
  const groups = [
    { title: "오늘", list: items.filter((n) => toSeoulDate(n.at) === today), today: true },
    { title: "이전 알림", list: items.filter((n) => toSeoulDate(n.at) !== today), today: false },
  ].filter((g) => g.list.length > 0);

  return (
    <div className={pageShell.default}>
      <NavBar title="알림" />
      {items.length === 0 ? (
        <div className="pt-60">
          <EmptyState title="새 알림이 없어요" body={<>댓글, 응원, 배송 소식이 오면<br />여기에서 알려 드려요.</>} />
        </div>
      ) : (
        <main className="flex flex-col gap-4 px-gutter pt-2 pb-[max(24px,env(safe-area-inset-bottom))]">
          {groups.map((g) => (
            <section key={g.title} aria-label={g.title} className="flex flex-col gap-1">
              <h2 className="text-label-bold text-text-secondary">{g.title}</h2>
              <ul>
                {g.list.map((n) => (
                  <Row key={n.id} n={n} today={g.today} />
                ))}
              </ul>
            </section>
          ))}
          {cursor && (
            <button type="button" onClick={more} disabled={loading} className="py-3 text-label-medium text-text-secondary disabled:opacity-50">
              {loading ? "불러오는 중이에요" : "더 보기"}
            </button>
          )}
        </main>
      )}
    </div>
  );
}
