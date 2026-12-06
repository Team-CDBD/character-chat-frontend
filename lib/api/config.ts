/**
 * 환경변수는 호출 시점에 읽습니다(테스트에서 바꿀 수 있게).
 * NEXT_PUBLIC_API_BASE_URL이 비어 있으면 같은 오리진의 /api/* (현재는 mock 라우트)를 사용합니다.
 */
export function chatStreamUrl(): string {
  const base = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  return `${base}/api/chat/stream`;
}

/** 이 시간 동안 새 데이터(첫 토큰 포함)가 전혀 없으면 timeout으로 처리 */
export function chatIdleTimeoutMs(): number {
  const value = Number(process.env.NEXT_PUBLIC_CHAT_IDLE_TIMEOUT_MS);
  return Number.isFinite(value) && value > 0 ? value : 30_000;
}
