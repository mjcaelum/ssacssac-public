// M-HM-06 알림 (Figma 2066:10377, 빈 상태 2100:14320). 내 게시물의 댓글·응원, 배송 단계 변경. 열면 모두 읽음.
import { getNotifications } from "@/lib/server/actions/notifications";
import { NotificationList } from "./NotificationList";

export default async function NotificationsPage() {
  const first = await getNotifications();
  return <NotificationList initial={first} />;
}
