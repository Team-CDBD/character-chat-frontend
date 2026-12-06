/** crypto.randomUUID는 http(비보안) 환경에서 없을 수 있어 폴백을 둡니다. */
export function createId(prefix = "id"): string {
  const uuid =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}-${uuid}`;
}
