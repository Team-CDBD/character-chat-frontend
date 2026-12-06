'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CharacterManageScreen } from "@/components/screens";
import { ConfirmModal } from "@/components/ui";
import { useCharacterRoute } from "@/components/use-character-route";
import { routes } from "@/lib/routes";
import { useAppStore } from "@/lib/store";

export default function CharacterManagePage() {
  const router = useRouter();
  const character = useCharacterRoute();
  const [modal, setModal] = useState<"reset" | "delete" | "">("");
  if (!character) return null;

  const confirm = () => {
    const { resetChat, setCharacter, setNotice } = useAppStore.getState();
    if (modal === "reset") {
      resetChat();
      setNotice("대화를 초기화했어요.");
      setModal("");
    } else if (modal === "delete") {
      resetChat();
      setCharacter(null);
      setNotice("캐릭터를 삭제했어요.");
      router.replace(routes.characters);
    }
  };

  return (
    <>
      <CharacterManageScreen character={character}
        onBack={() => router.push(routes.characters)}
        onEdit={() => router.push(routes.edit(character.id))}
        onReset={() => setModal("reset")} onDelete={() => setModal("delete")} />
      {modal && (
        <ConfirmModal
          title={modal === "reset" ? "정말 대화를 초기화할까요?" : "캐릭터를 삭제할까요?"}
          description={modal === "reset"
            ? "대화 기록과 기억, 관계 상태가 삭제됩니다. 캐릭터 설정은 유지됩니다."
            : "캐릭터 설정과 모든 대화, 기억이 영구적으로 삭제됩니다. 삭제 후 복구할 수 없습니다."}
          confirmLabel={modal === "reset" ? "초기화하기" : "삭제하기"}
          onConfirm={confirm} onCancel={() => setModal("")} />
      )}
    </>
  );
}
