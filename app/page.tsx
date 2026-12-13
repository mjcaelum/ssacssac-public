import { redirect } from "next/navigation";

// 주소만 치고 들어온 경우. 로그인·인트로 여부는 proxy가 먼저 가른다.
export default function Page() {
  redirect("/home");
}
