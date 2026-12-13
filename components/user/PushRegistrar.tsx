"use client";
// 앱(Capacitor) 안에서만 푸시 토큰을 등록하고, 알림을 눌러 들어오면 path로 이동한다. 웹 브라우저에서는 아무것도 하지 않는다.
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { safeNext } from "@/lib/domain/login";
import { registerPushToken } from "@/lib/server/actions/push";

export const PUSH_TOKEN_KEY = "pushToken";

export function PushRegistrar(): null {
  const router = useRouter();
  const pathname = usePathname();
  const skip = pathname.startsWith("/welcome") || pathname.startsWith("/login");

  useEffect(() => {
    if (skip) return;
    let cancelled = false;
    const handles: { remove: () => Promise<void> }[] = [];
    (async () => {
      const { Capacitor } = await import("@capacitor/core");
      // 옛 APK처럼 네이티브에 FirebaseMessaging이 없으면 호출하지 않고 조용히 넘어간다
      if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable("FirebaseMessaging")) return;
      const { FirebaseMessaging } = await import("@capacitor-firebase/messaging");
      let perm = await FirebaseMessaging.checkPermissions();
      if (perm.receive.startsWith("prompt")) perm = await FirebaseMessaging.requestPermissions();
      if (perm.receive !== "granted" || cancelled) return;
      const platform = Capacitor.getPlatform() === "ios" ? "ios" : "android";
      let last = "";
      const save = (token: string) => {
        if (!token || token === last) return;
        last = token;
        localStorage.setItem(PUSH_TOKEN_KEY, token);
        registerPushToken(token, platform)
          .then((r) => {
            if (!r.ok) console.warn("푸시 토큰 등록 실패", r.code);
          })
          .catch(() => console.warn("푸시 토큰 등록 중 오류"));
      };
      const add = [
        await FirebaseMessaging.addListener("tokenReceived", (e) => save(e.token)),
        await FirebaseMessaging.addListener("notificationActionPerformed", (e) => {
          const p = e.notification.data;
          const raw = p && typeof p === "object" ? (p as Record<string, unknown>).path : null;
          const path = typeof raw === "string" ? safeNext(raw) : null;
          if (path) router.push(path);
        }),
      ];
      handles.push(...add);
      if (cancelled) return handles.forEach((h) => void h.remove());
      save((await FirebaseMessaging.getToken()).token);
    })().catch(() => {});
    return () => {
      cancelled = true;
      handles.forEach((h) => void h.remove());
    };
  }, [skip, router]);

  return null;
}
