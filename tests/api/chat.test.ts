import { describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { server } from "../../mocks/server";
import { CHAT_STREAM_URL } from "../../mocks/handlers";
import { controllableSse, sseResponse } from "../../mocks/sse";
import { streamChat, toRequestMessages } from "../../lib/api/chat";
import { ApiError } from "../../lib/api/errors";
import type { ChatStreamRequest } from "../../lib/api/types";
import type { Character, ChatMessage } from "../../lib/types";

const character = { id: "c1", name: "현우" } as Character;
const request: ChatStreamRequest = { character, messages: [{ role: "user", content: "안녕" }] };
const fast = { retryDelayMs: 1 };

async function collect(gen: AsyncGenerator<string>) {
  const out: string[] = [];
  for await (const chunk of gen) out.push(chunk);
  return out;
}
async function failure(gen: AsyncGenerator<string>): Promise<ApiError> {
  try {
    await collect(gen);
  } catch (error) {
    return error as ApiError;
  }
  throw new Error("실패해야 하는데 성공했어요");
}

describe("streamChat", () => {
  it("기본 핸들러의 스트림을 조각 단위로 돌려준다", async () => {
    expect(await collect(streamChat(request, fast))).toEqual(["안녕", ", 왔구나."]);
  });

  it("요청 본문에 캐릭터와 메시지를 담아 보낸다", async () => {
    let body: unknown;
    server.use(
      http.post(CHAT_STREAM_URL, async ({ request: req }) => {
        body = await req.json();
        return sseResponse([{ type: "done" }]);
      }),
    );
    await collect(streamChat(request, fast));
    expect(body).toMatchObject({ character: { id: "c1" }, messages: [{ role: "user", content: "안녕" }] });
  });

  it("done 이벤트 없이 연결이 끝나면 stream 오류", async () => {
    server.use(http.post(CHAT_STREAM_URL, () => sseResponse([{ type: "delta", text: "안" }])));
    const error = await failure(streamChat(request, fast));
    expect(error).toMatchObject({ kind: "stream" });
  });

  it("서버가 error 이벤트를 보내면 stream 오류 (받은 뒤에는 재시도하지 않음)", async () => {
    const calls = vi.fn();
    server.use(
      http.post(CHAT_STREAM_URL, () => {
        calls();
        return sseResponse([{ type: "delta", text: "안" }, { type: "error", message: "boom" }]);
      }),
    );
    const error = await failure(streamChat(request, fast));
    expect(error.kind).toBe("stream");
    expect(calls).toHaveBeenCalledTimes(1);
  });

  it("5xx는 최대 2번까지 자동 재시도하고, 이후 성공하면 이어서 받는다", async () => {
    const calls = vi.fn();
    server.use(
      http.post(CHAT_STREAM_URL, () => {
        calls();
        if (calls.mock.calls.length < 3) return HttpResponse.json({}, { status: 503 });
        return sseResponse([{ type: "delta", text: "성공" }, { type: "done" }]);
      }),
    );
    expect(await collect(streamChat(request, fast))).toEqual(["성공"]);
    expect(calls).toHaveBeenCalledTimes(3);
  });

  it("재시도를 다 써도 실패하면 http 오류", async () => {
    const calls = vi.fn();
    server.use(http.post(CHAT_STREAM_URL, () => { calls(); return HttpResponse.json({}, { status: 500 }); }));
    const error = await failure(streamChat(request, fast));
    expect(error).toMatchObject({ kind: "http", status: 500 });
    expect(calls).toHaveBeenCalledTimes(3); // 최초 1 + 재시도 2
  });

  it("4xx는 재시도하지 않는다", async () => {
    const calls = vi.fn();
    server.use(http.post(CHAT_STREAM_URL, () => { calls(); return HttpResponse.json({}, { status: 400 }); }));
    const error = await failure(streamChat(request, fast));
    expect(error).toMatchObject({ kind: "http", status: 400, retryable: false });
    expect(calls).toHaveBeenCalledTimes(1);
  });

  it("네트워크 오류는 network 종류로 분류한다", async () => {
    server.use(http.post(CHAT_STREAM_URL, () => HttpResponse.error()));
    const error = await failure(streamChat(request, { ...fast, maxRetries: 0 }));
    expect(error.kind).toBe("network");
  });

  it("데이터가 일정 시간 오지 않으면 timeout", async () => {
    const sse = controllableSse();
    server.use(http.post(CHAT_STREAM_URL, () => sse.response()));
    const error = await failure(streamChat(request, { ...fast, maxRetries: 0, idleTimeoutMs: 50 }));
    expect(error.kind).toBe("timeout");
  });

  it("중단하면 받은 조각까지만 전달하고 aborted로 끝난다", async () => {
    const sse = controllableSse();
    server.use(http.post(CHAT_STREAM_URL, () => sse.response()));
    const controller = new AbortController();
    const received: string[] = [];

    const run = (async () => {
      try {
        for await (const chunk of streamChat(request, { ...fast, signal: controller.signal })) received.push(chunk);
      } catch (error) {
        return error as ApiError;
      }
    })();

    sse.push({ type: "delta", text: "하나" });
    await vi.waitFor(() => expect(received).toEqual(["하나"]));
    controller.abort();
    const error = await run;
    expect(error?.kind).toBe("aborted");
    expect(received).toEqual(["하나"]);
  });

  it("이미 중단된 signal이면 요청을 보내지 않는다", async () => {
    const calls = vi.fn();
    server.use(http.post(CHAT_STREAM_URL, () => { calls(); return sseResponse([{ type: "done" }]); }));
    const controller = new AbortController();
    controller.abort();
    const error = await failure(streamChat(request, { ...fast, signal: controller.signal }));
    expect(error.kind).toBe("aborted");
    expect(calls).not.toHaveBeenCalled();
  });
});

describe("toRequestMessages", () => {
  const m = (role: ChatMessage["role"], content: string, status?: ChatMessage["status"]): ChatMessage => ({ id: content, role, content, status });

  it("실패한 응답과 빈 응답은 제외하고, 중단됐지만 내용이 있는 응답은 포함한다", () => {
    const result = toRequestMessages([
      m("user", "1"), m("assistant", "", "error"), m("user", "2"),
      m("assistant", "부분", "stopped"), m("user", "3"), m("assistant", "", "streaming"),
    ]);
    expect(result).toEqual([
      { role: "user", content: "1\n\n2" },
      { role: "assistant", content: "부분" },
      { role: "user", content: "3" },
    ]);
  });
});
