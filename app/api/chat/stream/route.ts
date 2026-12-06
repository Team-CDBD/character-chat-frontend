/**
 * ⚠️ 개발용 목업 서버입니다. 실제 백엔드가 생기면 NEXT_PUBLIC_API_BASE_URL을 그쪽으로 지정하고 이 파일은 지우세요.
 * 요청/응답 규약은 lib/api/types.ts 참고 (SSE, data: JSON 이벤트).
 *
 * 마지막 사용자 메시지로 실패 상황을 흉내 낼 수 있어요:
 *   /error  → 처음부터 HTTP 500 (자동 재시도 후 실패)
 *   /fail   → 몇 글자 받은 뒤 서버가 error 이벤트 전송
 *   /cut    → 몇 글자 받은 뒤 done 없이 연결 종료
 *   /slow   → 아무 데이터도 보내지 않음 (idle timeout 확인용)
 *   /long   → 긴 마크다운 응답 (자동 스크롤 확인용)
 */
import type { ChatStreamRequest, StreamEvent } from "@/lib/api/types";

export const dynamic = "force-dynamic";

const encoder = new TextEncoder();
const sse = (event: StreamEvent) => encoder.encode(`data: ${JSON.stringify(event)}\n\n`);

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => { clearTimeout(timer); resolve(); }, { once: true });
  });
}

function buildReply(name: string, userText: string): string {
  if (userText.startsWith("/long")) {
    const lines = Array.from({ length: 40 }, (_, i) => `${i + 1}. 긴 응답 테스트 문장이에요. 스크롤이 따라오는지 확인해 보세요.`);
    return `*${name}이(가) 천천히 이야기를 이어간다.*\n\n${lines.join("\n")}\n\n여기까지야.`;
  }
  return `*${name}이(가) 잠깐 생각하더니 입을 열었다.*\n\n“${userText.slice(0, 60)}”라고? 긴장하지 마. 네가 준비한 만큼 잘할 거야.\n\n끝나면 연락해. **기다릴게.**`;
}

function toChunks(text: string, size: number): string[] {
  const chars = Array.from(text);
  const chunks: string[] = [];
  for (let i = 0; i < chars.length; i += size) chunks.push(chars.slice(i, i + size).join(""));
  return chunks;
}

export async function POST(request: Request) {
  let body: ChatStreamRequest;
  try {
    body = (await request.json()) as ChatStreamRequest;
  } catch {
    return Response.json({ message: "invalid json" }, { status: 400 });
  }

  const userText = [...(body.messages ?? [])].reverse().find((m) => m.role === "user")?.content ?? "";
  if (userText.startsWith("/error")) return Response.json({ message: "mock server error" }, { status: 500 });

  const chunks = toChunks(buildReply(body.character?.name ?? "캐릭터", userText), userText.startsWith("/long") ? 6 : 3);
  const signal = request.signal;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (userText.startsWith("/slow")) await sleep(120_000, signal);
        let sent = 0;
        for (const chunk of chunks) {
          if (signal.aborted) return;
          controller.enqueue(sse({ type: "delta", text: chunk }));
          sent += 1;
          if (sent === 8 && userText.startsWith("/fail")) {
            controller.enqueue(sse({ type: "error", message: "mock failure" }));
            controller.close();
            return;
          }
          if (sent === 8 && userText.startsWith("/cut")) {
            controller.close();
            return;
          }
          await sleep(30, signal);
        }
        if (signal.aborted) return;
        controller.enqueue(sse({ type: "done" }));
        controller.close();
      } catch {
        /* 클라이언트가 먼저 끊은 경우 */
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
