/**
 * Server-Sent Events 본문을 읽어 이벤트의 data 문자열을 하나씩 내보냅니다.
 * (POST + 스트리밍이 필요해서 EventSource 대신 fetch 스트림을 직접 파싱합니다.)
 */
export async function* readSSE(body: ReadableStream<Uint8Array>, signal?: AbortSignal): AsyncGenerator<string> {
  const reader = body.getReader();
  // 일부 환경(테스트용 fetch 목킹 등)에서는 fetch를 abort해도 이미 받은 본문 스트림이 끊기지 않습니다.
  // 그래서 abort 시 리더를 직접 취소해 대기 중인 read()가 반드시 끝나게 합니다.
  const onAbort = () => void reader.cancel().catch(() => {});
  if (signal?.aborted) onAbort();
  else signal?.addEventListener("abort", onAbort, { once: true });
  const decoder = new TextDecoder();
  let buffer = "";

  const extractData = (rawEvent: string): string | null => {
    const lines = rawEvent
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).replace(/^ /, ""));
    return lines.length ? lines.join("\n") : null;
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      // \r\n이 청크 경계에서 쪼개질 수 있어서 누적 버퍼 전체에서 치환합니다.
      buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, "\n");

      let boundary: number;
      while ((boundary = buffer.indexOf("\n\n")) !== -1) {
        const rawEvent = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const data = extractData(rawEvent);
        if (data !== null) yield data;
      }
    }

    buffer = (buffer + decoder.decode()).replace(/\r\n/g, "\n");
    if (buffer.trim()) {
      const data = extractData(buffer);
      if (data !== null) yield data;
    }
  } finally {
    signal?.removeEventListener("abort", onAbort);
    // 소비자가 중간에 멈춰도(abort 등) 네트워크 연결을 확실히 닫습니다.
    reader.cancel().catch(() => {});
  }
}
