'use client';

import { useRouter } from "next/navigation";
import { ChatScreen } from "@/components/screens";
import { useCharacterRoute } from "@/components/use-character-route";
import { useChat } from "@/lib/hooks/useChat";
import { routes } from "@/lib/routes";

export default function ChatPage() {
  const router = useRouter();
  const character = useCharacterRoute();
  const chat = useChat(character);
  if (!character) return null;

  const toDetail = () => router.push(routes.character(character.id));

  return (
    <ChatScreen character={character} messages={chat.messages}
      isStreaming={chat.isStreaming} canRegenerate={chat.canRegenerate}
      onSend={chat.send} onStop={chat.stop} onRegenerate={chat.regenerate}
      onBack={toDetail} onInfo={toDetail} />
  );
}
