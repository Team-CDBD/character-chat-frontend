'use client';

import { useRouter } from "next/navigation";
import { SuccessScreen } from "@/components/screens";
import { useCharacterRoute } from "@/components/use-character-route";
import { routes } from "@/lib/routes";

export default function CharacterEditDonePage() {
  const router = useRouter();
  const character = useCharacterRoute();
  if (!character) return null;
  return <SuccessScreen onDone={() => router.push(routes.character(character.id))} />;
}
