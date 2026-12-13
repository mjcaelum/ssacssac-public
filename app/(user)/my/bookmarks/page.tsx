// 예전 북마크한 이웃 주소 → 내 이웃(v1.6, 03-structure 라우트 표)
import { redirect } from "next/navigation";

export default function BookmarksRedirect() {
  redirect("/my/neighbors");
}
