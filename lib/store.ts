import { create } from "zustand";
import type { Character, ChatMessage } from "./types";

export type { Character, ChatMessage, MessageStatus, Persona } from "./types";

type AppState = {
  email: string;
  setEmail: (email: string) => void;

  character: Character | null;
  setCharacter: (character: Character | null) => void;

  messages: ChatMessage[];
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  updateMessage: (id: string, patch: Partial<ChatMessage>) => void;
  appendToMessage: (id: string, text: string) => void;
  /** 마지막 메시지가 assistant일 때만 제거합니다. */
  removeLastAssistant: () => void;
  resetChat: () => void;

  /** 화면 하단 토스트 문구. 빈 문자열이면 숨김. */
  notice: string;
  setNotice: (notice: string) => void;
};

const sample: Character = {
  id: "demo-1",
  name: "강현우",
  intro: "10년 된 소꿉친구. 무뚝뚝하지만 은근히 나를 챙겨준다.",
  personality: "무뚝뚝하지만 다정함",
  speech: "짧은 반말",
  relation: "10년 된 소꿉친구",
  background: "같은 동네에서 성장",
  extra: "말보다 행동으로 표현한다.",
  firstScene: "비가 내리는 저녁. 회사 앞에서 현우가 우산을 들고 기다리고 있다.\n\n“또 우산 안 가져왔지.”",
  personaName: "예진",
  personaAge: "20대",
  personaJob: "백엔드 개발자",
  personaRelation: "현우와 중학교 때부터 친구",
  personaExtra: "최근 면접을 준비하고 있다.",
};

export const useAppStore = create<AppState>((set) => ({
  email: "example@email.com",
  setEmail: (email) => set({ email }),

  character: sample,
  setCharacter: (character) => set({ character }),

  messages: [],
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((s) => ({ messages: [...s.messages, message] })),
  updateMessage: (id, patch) =>
    set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
  appendToMessage: (id, text) =>
    set((s) => ({
      messages: s.messages.map((m) => (m.id === id ? { ...m, content: m.content + text } : m)),
    })),
  removeLastAssistant: () =>
    set((s) => {
      const last = s.messages[s.messages.length - 1];
      return last?.role === "assistant" ? { messages: s.messages.slice(0, -1) } : s;
    }),
  resetChat: () => set({ messages: [] }),

  notice: "",
  setNotice: (notice) => set({ notice }),
}));
