import { beforeEach, describe, expect, it } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { server } from "../../mocks/server";
import { CHAT_STREAM_URL } from "../../mocks/handlers";
import { controllableSse, sseResponse } from "../../mocks/sse";
import { useChat } from "../../lib/hooks/useChat";
import { useAppStore } from "../../lib/store";
import type { Character } from "../../lib/types";

const character = { id: "c1", name: "현우", firstScene: "장면" } as Character;
const state = () => useAppStore.getState().messages;

beforeEach(() => useAppStore.setState({ messages: [] }));

describe("useChat", () => {
  it("전송하면 사용자 메시지가 쌓이고 응답이 스트리밍되어 완료된다", async () => {
    const sse = controllableSse();
    server.use(http.post(CHAT_STREAM_URL, () => sse.response()));
    const { result } = renderHook(() => useChat(character));

    act(() => { result.current.send("  안녕  "); });
    expect(state().map((m) => [m.role, m.content, m.status])).toEqual([
      ["user", "안녕", "done"],
      ["assistant", "", "streaming"],
    ]);
    expect(result.current.isStreaming).toBe(true);

    sse.push({ type: "delta", text: "왔" });
    await waitFor(() => expect(state()[1].content).toBe("왔"));
    sse.push({ type: "delta", text: "구나" });
    sse.push({ type: "done" });
    sse.close();

    await waitFor(() => expect(state()[1]).toMatchObject({ content: "왔구나", status: "done" }));
    expect(result.current.isStreaming).toBe(false);
  });

  it("빈 입력은 보내지 않고, 응답 중에는 새 전송을 막는다", async () => {
    const sse = controllableSse();
    server.use(http.post(CHAT_STREAM_URL, () => sse.response()));
    const { result } = renderHook(() => useChat(character));

    expect(result.current.send("   ")).toBe(false);
    expect(state()).toHaveLength(0);

    act(() => { result.current.send("첫 번째"); });
    expect(result.current.send("두 번째")).toBe(false);
    expect(state()).toHaveLength(2);
  });

  it("중단하면 받은 내용은 남기고 stopped로 끝낸다", async () => {
    const sse = controllableSse();
    server.use(http.post(CHAT_STREAM_URL, () => sse.response()));
    const { result } = renderHook(() => useChat(character));

    act(() => { result.current.send("안녕"); });
    sse.push({ type: "delta", text: "부분" });
    await waitFor(() => expect(state()[1].content).toBe("부분"));

    act(() => result.current.stop());
    await waitFor(() => expect(state()[1].status).toBe("stopped"));
    expect(state()[1].content).toBe("부분");
    expect(result.current.isStreaming).toBe(false);
    expect(result.current.canRegenerate).toBe(true);
  });

  it("서버 오류면 내 메시지는 보존하고 error 상태 + 안내 문구를 남긴다", async () => {
    server.use(http.post(CHAT_STREAM_URL, () => HttpResponse.json({}, { status: 400 })));
    const { result } = renderHook(() => useChat(character));

    act(() => { result.current.send("안녕"); });
    await waitFor(() => expect(state()[1].status).toBe("error"));
    expect(state()[0]).toMatchObject({ role: "user", content: "안녕" });
    expect(state()[1].error).toBe("요청을 처리하지 못했어요.");
    expect(result.current.canRegenerate).toBe(true);
  });

  it("스트림 도중 실패하면 받은 부분은 남기고 error로 표시한다", async () => {
    server.use(http.post(CHAT_STREAM_URL, () => sseResponse([{ type: "delta", text: "반쯤" }, { type: "error" }])));
    const { result } = renderHook(() => useChat(character));

    act(() => { result.current.send("안녕"); });
    await waitFor(() => expect(state()[1].status).toBe("error"));
    expect(state()[1].content).toBe("반쯤");
  });

  it("내용 없이 끝난 응답은 오류로 처리한다", async () => {
    server.use(http.post(CHAT_STREAM_URL, () => sseResponse([{ type: "done" }])));
    const { result } = renderHook(() => useChat(character));
    act(() => { result.current.send("안녕"); });
    await waitFor(() => expect(state()[1]).toMatchObject({ status: "error", error: "응답이 비어 있어요." }));
  });

  it("실패 후 다시 시도하면 실패한 메시지를 교체하고, 맥락에는 실패분이 섞이지 않는다", async () => {
    server.use(http.post(CHAT_STREAM_URL, () => HttpResponse.json({}, { status: 400 })));
    const { result } = renderHook(() => useChat(character));
    act(() => { result.current.send("안녕"); });
    await waitFor(() => expect(state()[1].status).toBe("error"));

    let sentBody: { messages: unknown[] } | undefined;
    server.use(
      http.post(CHAT_STREAM_URL, async ({ request }) => {
        sentBody = (await request.json()) as { messages: unknown[] };
        return sseResponse([{ type: "delta", text: "이번엔 성공" }, { type: "done" }]);
      }),
    );
    act(() => { result.current.regenerate(); });
    await waitFor(() => expect(state()[1]).toMatchObject({ content: "이번엔 성공", status: "done" }));
    expect(state()).toHaveLength(2);
    expect(sentBody?.messages).toEqual([{ role: "user", content: "안녕" }]);
  });

  it("완료된 응답도 다시 생성하면 교체된다", async () => {
    const { result } = renderHook(() => useChat(character));
    act(() => { result.current.send("안녕"); });
    await waitFor(() => expect(state()[1].status).toBe("done"));
    const firstId = state()[1].id;

    server.use(http.post(CHAT_STREAM_URL, () => sseResponse([{ type: "delta", text: "새 답변" }, { type: "done" }])));
    act(() => { result.current.regenerate(); });
    await waitFor(() => expect(state()[1]).toMatchObject({ content: "새 답변", status: "done" }));
    expect(state()[1].id).not.toBe(firstId);
    expect(state()).toHaveLength(2);
  });

  it("사용자 발화가 없으면 다시 생성할 수 없다", () => {
    useAppStore.setState({ messages: [{ id: "a", role: "assistant", content: "인사", status: "done" }] });
    const { result } = renderHook(() => useChat(character));
    expect(result.current.canRegenerate).toBe(false);
    expect(result.current.regenerate()).toBe(false);
    expect(state()).toHaveLength(1);
  });

  it("화면을 벗어나면 진행 중인 응답을 중단한다", async () => {
    const sse = controllableSse();
    server.use(http.post(CHAT_STREAM_URL, () => sse.response()));
    const { result, unmount } = renderHook(() => useChat(character));
    act(() => { result.current.send("안녕"); });
    sse.push({ type: "delta", text: "일부" });
    await waitFor(() => expect(state()[1].content).toBe("일부"));

    unmount();
    await waitFor(() => expect(state()[1].status).toBe("stopped"));
  });

  it("남아 있던 '생성 중' 상태는 마운트 시 정리한다", () => {
    useAppStore.setState({ messages: [{ id: "u", role: "user", content: "q" }, { id: "a", role: "assistant", content: "…", status: "streaming" }] });
    const { result } = renderHook(() => useChat(character));
    expect(state()[1].status).toBe("stopped");
    expect(result.current.isStreaming).toBe(false);
  });
});
