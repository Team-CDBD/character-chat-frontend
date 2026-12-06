import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty">
      <h2>페이지를 찾을 수 없어요</h2>
      <p>주소가 바뀌었거나 없는 페이지예요.</p>
      <Link href="/characters" className="action" style={{ display: "grid", placeItems: "center", textDecoration: "none" }}>
        내 캐릭터로 가기
      </Link>
    </div>
  );
}
