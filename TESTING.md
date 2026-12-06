# 테스트

## 설치·실행
```bash
npm install
npm test                      # Vitest (단위·컴포넌트·API·통합)
npm run typecheck
npx playwright install chromium   # 최초 1회
npm run test:e2e              # Playwright (브라우저)
```
CI에서는 `CI=1 npm run test:e2e`로 실행하면 `next build` + `next start` 기준으로 돌아갑니다.

## 구성
| 파일 | 대상 |
|---|---|
| `tests/store.test.ts` | Zustand 스토어(메시지 추가·이어붙이기·제거, 토스트) |
| `tests/ui.test.tsx`, `tests/screens.test.tsx` | 공통 UI, 로그인·목록 화면 |
| `tests/api/sse.test.ts` | SSE 파서(청크 경계, CRLF, 주석, 마지막 이벤트) |
| `tests/api/chat.test.ts` | `streamChat`: 정상/done 누락/서버 error/5xx 재시도/4xx/네트워크/timeout/중단, 요청 메시지 구성 |
| `tests/hooks/useChat.test.tsx` | 전송·중복 전송 방지·중단·실패·재시도·재생성·언마운트 중단 |
| `tests/hooks/useStickToBottom.test.tsx` | 자동 스크롤(따라가기/멈춤/복귀) |
| `tests/chat-screen.test.tsx` | 채팅 화면: 한글 조합 중 Enter, 중단 버튼, 오류·재시도 UI, 첫 장면 중복 |
| `tests/chat-page.test.tsx` | 채팅 페이지 통합(화면+훅+MSW), 잘못된 id 리다이렉트 |
| `e2e/basic.spec.ts` | 라우팅, 뒤로가기, 잘못된 주소 |
| `e2e/chat.spec.ts` | 스트리밍, 새로고침, 오류·재시도, 자동 재시도, 중간 실패, 끊김, timeout, 중단, 자동 스크롤, 삭제 |

## 테스트 작성 팁
- API 목킹: `mocks/handlers.ts`의 기본 핸들러(정상 스트림)를 `server.use(...)`로 덮어씁니다.
  - `sseResponse([...events])`: 이벤트를 한 번에 보내고 종료
  - `controllableSse()`: 테스트가 `push()`로 조각을 직접 흘려보냄 → 중단/지연 시나리오에 사용
- jsdom에는 레이아웃이 없어서 `tests/setup.ts`가 요소 크기와 `ResizeObserver`를 흉내 냅니다.
  자동 스크롤 테스트는 `scrollHeight/scrollTop`을 직접 지정합니다.
- 실제 스크롤·한글 IME·모바일 키보드 동작은 jsdom으로 검증할 수 없어서 e2e와 수동 QA로 확인합니다.
