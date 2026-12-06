import { http } from "msw";
import { sseResponse } from "./sse";

export const CHAT_STREAM_URL = "http://localhost:3000/api/chat/stream";

/** 기본 핸들러: 정상 스트림. 각 테스트에서 server.use(...)로 덮어씁니다. */
export const handlers = [
  http.post(CHAT_STREAM_URL, () =>
    sseResponse([
      { type: "delta", text: "안녕" },
      { type: "delta", text: ", 왔구나." },
      { type: "done" },
    ]),
  ),
];
