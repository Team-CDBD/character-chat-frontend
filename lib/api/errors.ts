export type ApiErrorKind =
  | "network" // 연결 자체 실패 (오프라인, DNS, CORS 등)
  | "http" // 서버가 4xx/5xx 응답
  | "timeout" // 일정 시간 동안 데이터가 오지 않음
  | "stream" // 스트림이 중간에 끊기거나 서버가 error 이벤트를 보냄
  | "aborted"; // 사용자가 중단

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;
  /** 같은 요청을 다시 보내면 성공할 가능성이 있는지 */
  readonly retryable: boolean;

  constructor(kind: ApiErrorKind, message?: string, options: { status?: number; retryable?: boolean } = {}) {
    super(message ?? kind);
    this.name = "ApiError";
    this.kind = kind;
    this.status = options.status;
    this.retryable = options.retryable ?? defaultRetryable(kind, options.status);
  }

  /** 화면에 그대로 보여줄 수 있는 문구 */
  get userMessage(): string {
    switch (this.kind) {
      case "network":
        return "네트워크에 연결할 수 없어요. 연결을 확인하고 다시 시도해 주세요.";
      case "timeout":
        return "응답이 너무 오래 걸려서 멈췄어요.";
      case "stream":
        return "응답이 중간에 끊겼어요.";
      case "aborted":
        return "응답을 중단했어요.";
      case "http":
        if (this.status === 429) return "요청이 많아요. 잠시 후 다시 시도해 주세요.";
        if (this.status && this.status >= 500) return "서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.";
        return "요청을 처리하지 못했어요.";
    }
  }
}

function defaultRetryable(kind: ApiErrorKind, status?: number): boolean {
  if (kind === "aborted") return false;
  if (kind === "http") return status === 429 || (status !== undefined && status >= 500);
  return true;
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException
    ? error.name === "AbortError"
    : error instanceof Error && error.name === "AbortError";
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (isAbortError(error)) return new ApiError("aborted");
  return new ApiError("stream", error instanceof Error ? error.message : String(error));
}
