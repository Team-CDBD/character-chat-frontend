import { chatIdleTimeoutMs, chatStreamUrl } from "./config";
import { ApiError, toApiError } from "./errors";
import { readSSE } from "./sse";
import type { ChatRequestMessage, ChatStreamRequest, StreamEvent } from "./types";
import type { ChatMessage } from "../types";

export type StreamChatOptions = {
  signal?: AbortSignal;
  /** 첫 토큰 전에 실패했을 때 자동 재시도 횟수 (기본 2) */
  maxRetries?: number;
  /** 첫 재시도 대기(ms). 이후 2배씩 증가 (기본 600) */
  retryDelayMs?: number;
  idleTimeoutMs?: number;
};

/**
 * 채팅 응답을 텍스트 조각 단위로 흘려주는 async generator.
 *  - 실패는 ApiError로 throw (kind: network | http | timeout | stream | aborted)
 *  - 아직 아무 토큰도 못 받은 상태의 재시도 가능한 실패만 자동 재시도
 *  - signal이 abort되면 즉시 네트워크를 끊고 ApiError("aborted")
 */
export async function* streamChat(
  request: ChatStreamRequest,
  options: StreamChatOptions = {},
): AsyncGenerator<string> {
  const { signal, maxRetries = 2, retryDelayMs = 600 } = options;
  let attempt = 0;

  while (true) {
    let received = false;
    try {
      for await (const chunk of streamOnce(request, options)) {
        received = true;
        yield chunk;
      }
      return;
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.kind === "aborted" || received || !apiError.retryable || attempt >= maxRetries) {
        throw apiError;
      }
      attempt += 1;
      await sleep(retryDelayMs * 2 ** (attempt - 1), signal);
    }
  }
}

async function* streamOnce(request: ChatStreamRequest, options: StreamChatOptions): AsyncGenerator<string> {
  const { signal, idleTimeoutMs = chatIdleTimeoutMs() } = options;
  if (signal?.aborted) throw new ApiError("aborted");

  const controller = new AbortController();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, idleTimeoutMs);
  };
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort, { once: true });

  const classify = (error: unknown, fallback: "network" | "stream"): ApiError => {
    if (error instanceof ApiError) return error;
    if (signal?.aborted) return new ApiError("aborted");
    if (timedOut) return new ApiError("timeout");
    return toApiError(error).kind === "aborted"
      ? new ApiError("aborted")
      : new ApiError(fallback, error instanceof Error ? error.message : undefined);
  };

  try {
    arm();

    let response: Response;
    try {
      response = await fetch(chatStreamUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        body: JSON.stringify(request),
        signal: controller.signal,
      });
    } catch (error) {
      throw classify(error, "network");
    }

    if (!response.ok) throw new ApiError("http", `HTTP ${response.status}`, { status: response.status });
    if (!response.body) throw new ApiError("stream", "응답 본문이 없어요");

    let finished = false;
    try {
      for await (const data of readSSE(response.body, controller.signal)) {
        arm();
        const event = parseEvent(data);
        if (event.type === "delta") {
          if (event.text) yield event.text;
        } else if (event.type === "done") {
          finished = true;
          break;
        } else {
          throw new ApiError("stream", event.message ?? "server error");
        }
      }
    } catch (error) {
      throw classify(error, "stream");
    }

    // abort/timeout으로 읽기가 끝난 경우를 "끊김"보다 먼저 구분합니다.
    if (signal?.aborted) throw new ApiError("aborted");
    if (timedOut) throw new ApiError("timeout");
    if (!finished) throw new ApiError("stream", "연결이 done 이벤트 없이 종료됨");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
    controller.abort(); // 남아 있는 연결 정리 (이미 끝났다면 no-op)
  }
}

function parseEvent(data: string): StreamEvent {
  try {
    const event = JSON.parse(data) as StreamEvent;
    if (event && typeof event === "object" && "type" in event) return event;
  } catch {
    /* fallthrough */
  }
  throw new ApiError("stream", "잘못된 스트림 이벤트", { retryable: false });
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new ApiError("aborted"));
    const onAbort = () => {
      clearTimeout(timer);
      reject(new ApiError("aborted"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * 화면 메시지 → 요청 메시지.
 *  - 실패/빈 assistant 메시지는 맥락에서 제외 (중단된 응답은 내용이 있을 때만 포함)
 *  - 같은 role이 연속되면 합침 (실패 후 사용자가 이어서 말한 경우 등)
 */
export function toRequestMessages(messages: ChatMessage[]): ChatRequestMessage[] {
  const result: ChatRequestMessage[] = [];
  for (const message of messages) {
    if (message.role === "assistant") {
      const usable = message.status === undefined || message.status === "done" || (message.status === "stopped" && message.content);
      if (!usable || !message.content) continue;
    }
    const previous = result[result.length - 1];
    if (previous && previous.role === message.role) previous.content += `\n\n${message.content}`;
    else result.push({ role: message.role, content: message.content });
  }
  return result;
}
