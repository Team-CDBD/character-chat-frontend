'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SignupScreen } from "@/components/screens";
import { routes } from "@/lib/routes";
import { useAppStore } from "@/lib/store";

export default function SignupPage() {
  const router = useRouter();
  const email = useAppStore((s) => s.email);
  const setEmail = useAppStore((s) => s.setEmail);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <SignupScreen email={email} setEmail={setEmail} password={password} setPassword={setPassword}
      confirm={confirm} setConfirm={setConfirm} onSubmit={() => router.push(routes.characters)}
      onBack={() => router.push(routes.login)} onGoLogin={() => router.push(routes.login)} />
  );
}
