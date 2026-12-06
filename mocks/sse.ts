import { HttpResponse } from "msw";
import type { StreamEvent } from "../lib/api/types";

const encoder = new TextEncoder();
export const sseChunk = (event: StreamEvent | string) =>
  encoder.encode(`data: ${typeof event === "string" ? event : JSON.stringify(event)}\n\n`);

/** 이벤트를 한 번에 보내고 닫는 SSE 응답 */
export function sseResponse(events: Array<StreamEvent | string>) {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const event of events) controller.enqueue(sseChunk(event));
      controller.close();
    },
  });
  return new HttpResponse(stream, { headers: { "Content-Type": "text/event-stream" } });
}

/** 테스트가 직접 청크를 밀어 넣을 수 있는 열린 SSE 응답 (중단/지연 테스트용) */
export function controllableSse() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
  });
  return {
    response: () => new HttpResponse(stream, { headers: { "Content-Type": "text/event-stream" } }),
    push: (event: StreamEvent | string) => controller.enqueue(sseChunk(event)),
    close: () => controller.close(),
  };
}
