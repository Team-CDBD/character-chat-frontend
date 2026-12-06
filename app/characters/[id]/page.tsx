'use client';

import { useRouter } from "next/navigation";
import { CharacterDetailScreen } from "@/components/screens";
import { useCharacterRoute } from "@/components/use-character-route";
import { routes } from "@/lib/routes";

export default function CharacterDetailPage() {
  const router = useRouter();
  const character = useCharacterRoute();
  if (!character) return null;

  return (
    <CharacterDetailScreen character={character}
      onBack={() => router.push(routes.characters)}
      onChat={() => router.push(routes.chat(character.id))}
      onSettings={() => router.push(routes.edit(character.id))} />
  );
}
