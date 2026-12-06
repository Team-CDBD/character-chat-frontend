import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ChatScreen } from "../components/screens";
import type { Character, ChatMessage } from "../lib/types";

const character = { id: "c1", name: "강현우", firstScene: "비 내리는 저녁" } as Character;

function setup(over: Partial<React.ComponentProps<typeof ChatScreen>> = {}) {
  const props = {
    character, messages: [] as ChatMessage[], isStreaming: false, canRegenerate: false,
    onSend: vi.fn(() => true), onStop: vi.fn(), onRegenerate: vi.fn(), onBack: vi.fn(), onInfo: vi.fn(),
    ...over,
  };
  render(<ChatScreen {...props} />);
  return { props, input: screen.getByLabelText("메시지 입력") as HTMLInputElement };
}

describe("ChatScreen", () => {
  it("첫 장면은 한 번만 표시한다", () => {
    setup();
    expect(screen.getAllByText("비 내리는 저녁")).toHaveLength(1);
  });

  it("Enter로 전송하고 입력창을 비운다", () => {
    const { props, input } = setup();
    fireEvent.change(input, { target: { value: "안녕" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(props.onSend).toHaveBeenCalledWith("안녕");
    expect(input.value).toBe("");
  });

  it("한글 조합 중 Enter는 전송하지 않는다", () => {
    const { props, input } = setup();
    fireEvent.change(input, { target: { value: "안녀" } });
    fireEvent.keyDown(input, { key: "Enter", isComposing: true });
    fireEvent.keyDown(input, { key: "Enter", keyCode: 229 }); // Safari
    expect(props.onSend).not.toHaveBeenCalled();
    expect(input.value).toBe("안녀");
  });

  it("전송 실패(false)면 입력값을 유지한다", () => {
    const { input } = setup({ onSend: vi.fn(() => false) });
    fireEvent.change(input, { target: { value: "안녕" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input.value).toBe("안녕");
  });

  it("응답 중에는 전송 대신 중단 버튼이 보이고 Enter로 전송되지 않는다", () => {
    const { props, input } = setup({
      isStreaming: true,
      messages: [{ id: "u", role: "user", content: "q" }, { id: "a", role: "assistant", content: "", status: "streaming" }],
    });
    expect(screen.queryByRole("button", { name: "전송" })).not.toBeInTheDocument();
    expect(screen.getByText("답변 생성 중…")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "또" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(props.onSend).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "응답 중단" }));
    fireEvent.keyDown(input, { key: "Escape" });
    expect(props.onStop).toHaveBeenCalledTimes(2);
  });

  it("실패한 응답에 오류 문구와 '다시 시도'를 보여준다", () => {
    const { props } = setup({
      canRegenerate: true,
      messages: [{ id: "u", role: "user", content: "q" }, { id: "a", role: "assistant", content: "", status: "error", error: "서버에 문제가 생겼어요." }],
    });
    expect(screen.getByRole("alert")).toHaveTextContent("서버에 문제가 생겼어요.");
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(props.onRegenerate).toHaveBeenCalledTimes(1);
  });

  it("중단된 응답은 받은 내용과 안내를 함께 보여준다", () => {
    setup({
      canRegenerate: true,
      messages: [{ id: "u", role: "user", content: "q" }, { id: "a", role: "assistant", content: "부분 응답", status: "stopped" }],
    });
    expect(screen.getByText("부분 응답")).toBeInTheDocument();
    expect(screen.getByText("응답을 중단했어요.")).toBeInTheDocument();
  });

  it("다시 생성할 수 없는 상태에서는 하단 버튼이 비활성화된다", () => {
    setup({ canRegenerate: false });
    expect(screen.getByRole("button", { name: "마지막 답변 다시 생성" })).toBeDisabled();
  });
});
