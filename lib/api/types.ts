import type { Character } from "../types";

export type ChatRequestMessage = { role: "user" | "assistant"; content: string };

export type ChatStreamRequest = {
  character: Character;
  messages: ChatRequestMessage[];
};

/**
 * 스트림 이벤트 규약 (SSE의 data 필드에 JSON으로 담김)
 *  - delta: 응답 텍스트 조각
 *  - done:  정상 종료 (이게 없이 연결이 끝나면 "중간에 끊김"으로 처리)
 *  - error: 서버가 생성 도중 실패를 알림
 */
export type StreamEvent =
  | { type: "delta"; text: string }
  | { type: "done" }
  | { type: "error"; message?: string };
