'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoginScreen } from "@/components/screens";
import { routes } from "@/lib/routes";
import { useAppStore } from "@/lib/store";

export default function LoginPage() {
  const router = useRouter();
  const email = useAppStore((s) => s.email);
  const setEmail = useAppStore((s) => s.setEmail);
  const [password, setPassword] = useState("");

  return (
    <LoginScreen email={email} setEmail={setEmail} password={password} setPassword={setPassword}
      onLogin={() => router.push(routes.characters)} onGoSignup={() => router.push(routes.signup)} />
  );
}
