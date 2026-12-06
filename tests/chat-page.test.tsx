import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../mocks/server";
import { CHAT_STREAM_URL } from "../mocks/handlers";
import { sseResponse } from "../mocks/sse";
import { useAppStore } from "../lib/store";
import ChatPage from "../app/characters/[id]/chat/page";

const push = vi.fn();
const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace }),
  useParams: () => ({ id: "demo-1" }),
}));

beforeEach(() => {
  useAppStore.setState({ messages: [] });
  push.mockClear();
  replace.mockClear();
});

async function say(text: string) {
  const input = screen.getByLabelText("메시지 입력");
  fireEvent.change(input, { target: { value: text } });
  fireEvent.keyDown(input, { key: "Enter" });
}

describe("채팅 페이지 (화면 + 훅 + API 통합)", () => {
  it("메시지를 보내면 스트리밍 응답이 화면에 나타난다", async () => {
    render(<ChatPage />);
    await say("안녕");
    expect(screen.getByText("안녕")).toBeInTheDocument();
    expect(await screen.findByText("안녕, 왔구나.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "마지막 답변 다시 생성" })).toBeEnabled();
  });

  it("실패하면 오류와 '다시 시도'가 나오고, 누르면 복구된다", async () => {
    server.use(http.post(CHAT_STREAM_URL, () => HttpResponse.json({}, { status: 400 })));
    render(<ChatPage />);
    await say("안녕");
    expect(await screen.findByRole("alert")).toHaveTextContent("요청을 처리하지 못했어요.");
    expect(screen.getByText("안녕")).toBeInTheDocument(); // 내 메시지 보존

    server.use(http.post(CHAT_STREAM_URL, () => sseResponse([{ type: "delta", text: "복구됨" }, { type: "done" }])));
    fireEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(await screen.findByText("복구됨")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("없는 캐릭터 id면 목록으로 돌려보낸다", async () => {
    useAppStore.setState({ character: null });
    render(<ChatPage />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/characters"));
    useAppStore.setState({ character: { id: "demo-1" } as never });
  });
});
