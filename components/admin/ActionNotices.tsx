import { AdminNotice } from "./AdminNotice";

/** 폼 머리의 오류 줄 + 완료 줄(오류가 먼저). 사이에 다른 알림이 끼는 화면은 AdminNotice를 직접 둔다. */
export function ActionNotices({ error, done }: { error: string | null; done: string | null }) {
  return (
    <>
      {error && <AdminNotice tone="danger">{error}</AdminNotice>}
      {done && <AdminNotice icon="check">{done}</AdminNotice>}
    </>
  );
}
