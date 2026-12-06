'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CharacterEditScreen } from "@/components/screens";
import { useCharacterRoute } from "@/components/use-character-route";
import { routes } from "@/lib/routes";
import { useAppStore } from "@/lib/store";
import type { Character } from "@/lib/types";

function EditForm({ character }: { character: Character }) {
  const router = useRouter();
  const [form, setForm] = useState<Character>(character);
  const patch = (key: keyof Character, value: string) => setForm((current) => ({ ...current, [key]: value }));

  return (
    <CharacterEditScreen form={form} patch={patch}
      onBack={() => router.push(routes.manage(character.id))}
      onSave={() => {
        useAppStore.getState().setCharacter(form);
        router.push(routes.editDone(character.id));
      }} />
  );
}

export default function CharacterEditPage() {
  const character = useCharacterRoute();
  return character ? <EditForm character={character} /> : null;
}
