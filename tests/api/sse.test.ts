import { describe, expect, it } from "vitest";
import { readSSE } from "../../lib/api/sse";

function streamOf(...parts: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(c) {
      parts.forEach((p) => c.enqueue(encoder.encode(p)));
      c.close();
    },
  });
}

async function collect(stream: ReadableStream<Uint8Array>) {
  const out: string[] = [];
  for await (const data of readSSE(stream)) out.push(data);
  return out;
}

describe("readSSE", () => {
  it("이벤트를 data 단위로 분리한다", async () => {
    expect(await collect(streamOf("data: a\n\ndata: b\n\n"))).toEqual(["a", "b"]);
  });

  it("청크 경계에서 이벤트가 쪼개져도 이어 붙인다", async () => {
    expect(await collect(streamOf("da", "ta: 안", "녕\n", "\ndata: 끝\n\n"))).toEqual(["안녕", "끝"]);
  });

  it("CRLF 줄바꿈이 청크 경계에서 쪼개져도 처리한다", async () => {
    expect(await collect(streamOf("data: a\r", "\n\r", "\ndata: b\r\n\r\n"))).toEqual(["a", "b"]);
  });

  it("주석 줄과 data가 없는 이벤트는 무시한다", async () => {
    expect(await collect(streamOf(": ping\n\nevent: x\n\ndata: ok\n\n"))).toEqual(["ok"]);
  });

  it("마지막에 빈 줄 없이 끝나도 남은 이벤트를 내보낸다", async () => {
    expect(await collect(streamOf("data: a\n\ndata: tail"))).toEqual(["a", "tail"]);
  });
});
