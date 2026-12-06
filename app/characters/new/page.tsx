'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CharacterCreateScreen } from "@/components/screens";
import { DEFAULT_PERSONA, emptyCharacter } from "@/lib/character";
import { createId } from "@/lib/ids";
import { routes } from "@/lib/routes";
import { useAppStore } from "@/lib/store";
import type { Character, Persona } from "@/lib/types";

export default function NewCharacterPage() {
  const router = useRouter();
  const { setCharacter, setMessages, setNotice } = useAppStore.getState();
  const [form, setForm] = useState<Character>(() => emptyCharacter(createId("char")));
  const [persona, setPersona] = useState<Persona>(DEFAULT_PERSONA);
  const [step, setStep] = useState(1);

  const patch = (key: keyof Character, value: string) => setForm((current) => ({ ...current, [key]: value }));

  const save = () => {
    const created: Character = {
      ...form,
      personaName: persona.name, personaAge: persona.age, personaJob: persona.job,
      personaRelation: persona.relation, personaExtra: persona.extra,
    };
    setCharacter(created);
    setMessages([]);
    setNotice("캐릭터를 만들었어요.");
    router.push(routes.character(created.id));
  };

  return (
    <CharacterCreateScreen form={form} patch={patch} persona={persona} setPersona={setPersona}
      step={step} setStep={setStep} onSave={save} onBack={() => router.push(routes.characters)} />
  );
}
