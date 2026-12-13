"use client";
// Figma A-LG-01 (2017:4575). 네이티브 폼 검증 + 서버 오류 표시. 실패해도 입력은 그대로 둔다(uncontrolled + onSubmit).
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminButton } from "./AdminButton";
import { AdminInput } from "./AdminInput";
import { AdminNotice } from "./AdminNotice";
import { adminSignIn } from "./api";

export function AdminLoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setPending(true);
    const res = await adminSignIn(String(f.get("email")), String(f.get("password")));
    setPending(false);
    if (res.ok) return router.replace("/admin/seasons");
    setError(res.code === "FORBIDDEN" ? res.message : "아이디 또는 비밀번호가 맞지 않아요.");
  }

  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col gap-5">
      <div className="flex flex-col gap-3 pt-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-label-medium text-text-secondary">
            아이디
          </label>
          <AdminInput id="email" name="email" type="text" autoCapitalize="none" autoCorrect="off" autoComplete="username" required autoFocus />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-label-medium text-text-secondary">
            비밀번호
          </label>
          <AdminInput id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
      </div>
      {error && <AdminNotice tone="danger">{error}</AdminNotice>}
      <AdminButton type="submit" className="w-full" disabled={pending}>
        로그인
      </AdminButton>
    </form>
  );
}
