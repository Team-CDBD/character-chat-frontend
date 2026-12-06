'use client';

import { useRouter } from "next/navigation";
import { CharacterListScreen } from "@/components/screens";
import { routes } from "@/lib/routes";
import { useAppStore } from "@/lib/store";

export default function CharactersPage() {
  const router = useRouter();
  const character = useAppStore((s) => s.character);

  return (
    <CharacterListScreen character={character}
      onOpen={() => character && router.push(routes.character(character.id))}
      onManage={() => character && router.push(routes.manage(character.id))}
      onCreate={() => router.push(routes.newCharacter)} />
  );
}
