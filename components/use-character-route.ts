'use client';

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { routes } from "@/lib/routes";
import { useAppStore } from "@/lib/store";

/**
 * /characters/[id]/* 페이지용: URL의 id와 일치하는 캐릭터를 돌려줍니다.
 * 없으면(삭제됨, 새로고침으로 메모리 데이터 소실 등) 목록으로 보냅니다.
 */
export function useCharacterRoute() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const character = useAppStore((s) => s.character);
  const matched = character && character.id === id ? character : null;

  useEffect(() => {
    if (!matched) router.replace(routes.characters);
  }, [matched, router]);

  return matched;
}
