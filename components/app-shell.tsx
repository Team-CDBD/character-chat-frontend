'use client';

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { routes } from "@/lib/routes";

export function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const notice = useAppStore((s) => s.notice);
  const setNotice = useAppStore((s) => s.setNotice);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timer);
  }, [notice, setNotice]);

  return (
    <main className="app-shell">
      <div className="phone">
        {children}
        {notice && <div className="toast" role="status" onClick={() => setNotice("")}>{notice}</div>}
      </div>
      <div className="outside-note">
        <b>프로토타입</b>
        <span>로그인·캐릭터·채팅 데이터는 현재 브라우저 메모리에서만 동작합니다.</span>
        <button onClick={() => router.push(routes.login)}>처음 화면으로</button>
      </div>
    </main>
  );
}
