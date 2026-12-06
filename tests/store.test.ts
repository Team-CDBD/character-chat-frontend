import { beforeEach, describe, expect, it } from "vitest";
import { useAppStore } from "../lib/store";

beforeEach(() => useAppStore.setState({ messages: [], notice: "" }));

describe("Zustand 앱 상태", () => {
  it("메시지를 추가하고 초기화한다", () => {
    useAppStore.getState().addMessage({ id: "m1", role: "user", content: "안녕" });
    expect(useAppStore.getState().messages).toHaveLength(1);
    useAppStore.getState().resetChat();
    expect(useAppStore.getState().messages).toHaveLength(0);
  });

  it("마지막이 AI 메시지일 때만 제거한다", () => {
    const { setMessages } = useAppStore.getState();
    setMessages([
      { id: "1", role: "user", content: "질문" },
      { id: "2", role: "assistant", content: "답변" },
    ]);
    useAppStore.getState().removeLastAssistant();
    expect(useAppStore.getState().messages.map((m) => m.id)).toEqual(["1"]);

    useAppStore.getState().removeLastAssistant(); // 마지막이 user면 아무 일도 없음
    expect(useAppStore.getState().messages.map((m) => m.id)).toEqual(["1"]);
  });

  it("메시지 내용을 이어 붙이고 상태를 갱신한다", () => {
    const s = useAppStore.getState();
    s.addMessage({ id: "a", role: "assistant", content: "", status: "streaming" });
    useAppStore.getState().appendToMessage("a", "안");
    useAppStore.getState().appendToMessage("a", "녕");
    useAppStore.getState().updateMessage("a", { status: "done" });
    expect(useAppStore.getState().messages[0]).toMatchObject({ content: "안녕", status: "done" });
  });

  it("토스트 문구를 설정한다", () => {
    useAppStore.getState().setNotice("저장했어요");
    expect(useAppStore.getState().notice).toBe("저장했어요");
  });
});
