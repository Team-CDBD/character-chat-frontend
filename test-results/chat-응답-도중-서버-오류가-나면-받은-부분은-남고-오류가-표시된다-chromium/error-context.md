# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: chat.spec.ts >> 응답 도중 서버 오류가 나면 받은 부분은 남고 오류가 표시된다
- Location: e2e\chat.spec.ts:64:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByRole('alert')
Expected substring: "응답이 중간에 끊겼어요."
Error: strict mode violation: getByRole('alert') resolved to 2 elements:
    1) <div role="alert" class="bubble-note error">응답이 중간에 끊겼어요.</div> aka getByText('응답이 중간에 끊겼어요')
    2) <div role="alert" aria-live="assertive" id="__next-route-announcer__"></div> aka locator('[id="__next-route-announcer__"]')

Call log:
  - Expect "toContainText" getByRole('alert') with timeout 10000ms
  - waiting for getByRole('alert')
    7 × locator resolved to <div role="alert" aria-live="assertive" id="__next-route-announcer__"></div>
      - unexpected value ""

```

# Page snapshot

```yaml
- generic [ref=e1]:
  - main [ref=e2]:
    - generic [ref=e3]:
      - generic [ref=e4]:
        - button [ref=e5] [cursor=pointer]
        - generic [ref=e8]: 강현우
      - generic [ref=e11]:
        - generic [ref=e13]:
          - text: 첫 장면
          - paragraph [ref=e14]: 비가 내리는 저녁. 회사 앞에서 현우가 우산을 들고 기다리고 있다. “또 우산 안 가져왔지.”
        - paragraph [ref=e18]: /fail
        - generic [ref=e19]:
          - generic [ref=e20]: 강
          - generic [ref=e21]:
            - generic [ref=e22]:
              - paragraph [ref=e23]: "*강현우이(가) 잠깐 생각하더니 입을 열었다"
              - alert [ref=e24]: 응답이 중간에 끊겼어요.
            - button "다시 시도" [ref=e25] [cursor=pointer]
      - generic [ref=e26]:
        - textbox "메시지 입력" [active] [ref=e27]:
          - /placeholder: 여기에 메시지를 입력하세요
        - button "전송" [disabled] [ref=e28] [cursor=pointer]
      - generic [ref=e31]:
        - button "마지막 답변 다시 생성" [ref=e32] [cursor=pointer]
        - button "정보" [ref=e33] [cursor=pointer]
    - generic [ref=e34]:
      - generic [ref=e35]: 프로토타입
      - generic [ref=e36]: 로그인·캐릭터·채팅 데이터는 현재 브라우저 메모리에서만 동작합니다.
      - button "처음 화면으로" [ref=e37] [cursor=pointer]
  - button "Open Next.js Dev Tools" [ref=e43] [cursor=pointer]
  - alert [ref=e47]
```

# Test source

```ts
  1   | import { test, expect, type Page } from "@playwright/test";
  2   | 
  3   | /*
  4   |  * 목업 서버(app/api/chat/stream/route.ts)의 특수 명령:
  5   |  *   /error → HTTP 500 · /fail → 도중 서버 오류 · /cut → 도중 연결 끊김
  6   |  *   /slow → 무응답(idle timeout) · /long → 긴 응답
  7   |  */
  8   | 
  9   | async function openChat(page: Page) {
  10  |   await page.goto("/login");
  11  |   await page.getByRole("button", { name: "로그인" }).click();
  12  |   await page.getByText("강현우").click();
  13  |   await page.getByRole("button", { name: "대화 이야기하기" }).click();
  14  |   await expect(page).toHaveURL(/\/characters\/demo-1\/chat$/);
  15  | }
  16  | 
  17  | async function say(page: Page, text: string) {
  18  |   const input = page.getByLabel("메시지 입력");
  19  |   await input.fill(text);
  20  |   await input.press("Enter");
  21  | }
  22  | 
  23  | const distanceFromBottom = (page: Page) =>
  24  |   page.getByTestId("chat-scroller").evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
  25  | 
  26  | test("첫 장면은 한 번만 보이고, 메시지를 보내면 응답이 스트리밍으로 완성된다", async ({ page }) => {
  27  |   await openChat(page);
  28  |   await expect(page.getByText("또 우산 안 가져왔지.")).toHaveCount(1);
  29  | 
  30  |   await say(page, "안녕");
  31  |   await expect(page.getByText("안녕", { exact: true })).toBeVisible();
  32  |   await expect(page.getByRole("button", { name: "응답 중단" })).toBeVisible(); // 생성 중
  33  |   await expect(page.getByText("기다릴게.")).toBeVisible({ timeout: 10_000 });
  34  |   await expect(page.getByRole("button", { name: "응답 중단" })).toBeHidden();
  35  |   await expect(page.getByLabel("메시지 입력")).toHaveValue("");
  36  | });
  37  | 
  38  | test("새로고침해도 채팅 주소가 그대로 열린다", async ({ page }) => {
  39  |   await openChat(page);
  40  |   await page.reload();
  41  |   await expect(page).toHaveURL(/\/characters\/demo-1\/chat$/);
  42  |   await expect(page.getByLabel("메시지 입력")).toBeVisible();
  43  | });
  44  | 
  45  | test("서버 오류면 내 메시지는 남고, '다시 시도'로 복구된다", async ({ page }) => {
  46  |   await openChat(page);
  47  |   await page.route("**/api/chat/stream", (route) => route.fulfill({ status: 400, json: {} }), { times: 1 });
  48  | 
  49  |   await say(page, "안녕");
  50  |   await expect(page.getByRole("alert")).toContainText("요청을 처리하지 못했어요.");
  51  |   await expect(page.getByText("안녕", { exact: true })).toBeVisible();
  52  | 
  53  |   await page.getByRole("button", { name: "다시 시도" }).click();
  54  |   await expect(page.getByText("기다릴게.")).toBeVisible({ timeout: 10_000 });
  55  |   await expect(page.getByRole("alert")).toHaveCount(0);
  56  | });
  57  | 
  58  | test("5xx는 자동 재시도 후에도 실패하면 오류를 보여준다", async ({ page }) => {
  59  |   await openChat(page);
  60  |   await say(page, "/error");
  61  |   await expect(page.getByRole("alert")).toContainText("서버에 문제가 생겼어요.", { timeout: 15_000 });
  62  | });
  63  | 
  64  | test("응답 도중 서버 오류가 나면 받은 부분은 남고 오류가 표시된다", async ({ page }) => {
  65  |   await openChat(page);
  66  |   await say(page, "/fail");
> 67  |   await expect(page.getByRole("alert")).toContainText("응답이 중간에 끊겼어요.", { timeout: 10_000 });
      |                                         ^ Error: expect(locator).toContainText(expected) failed
  68  |   await expect(page.getByRole("button", { name: "다시 시도" })).toBeVisible();
  69  | });
  70  | 
  71  | test("연결이 done 없이 끊겨도 같은 방식으로 처리한다", async ({ page }) => {
  72  |   await openChat(page);
  73  |   await say(page, "/cut");
  74  |   await expect(page.getByRole("alert")).toContainText("응답이 중간에 끊겼어요.", { timeout: 10_000 });
  75  | });
  76  | 
  77  | test("무응답이면 idle timeout으로 멈추고 재시도할 수 있다", async ({ page }) => {
  78  |   await openChat(page);
  79  |   await say(page, "/slow");
  80  |   // webServer env: NEXT_PUBLIC_CHAT_IDLE_TIMEOUT_MS=2000 (+ 자동 재시도 대기)
  81  |   await expect(page.getByRole("alert")).toContainText("너무 오래 걸려서", { timeout: 20_000 });
  82  |   await expect(page.getByRole("button", { name: "다시 시도" })).toBeVisible();
  83  | });
  84  | 
  85  | test("응답 중단 버튼(또는 Esc)으로 멈추면 받은 만큼 남는다", async ({ page }) => {
  86  |   await openChat(page);
  87  |   await say(page, "/long");
  88  |   await expect(page.getByText("긴 응답 테스트 문장이에요.").first()).toBeVisible({ timeout: 10_000 });
  89  | 
  90  |   await page.getByRole("button", { name: "응답 중단" }).click();
  91  |   await expect(page.getByText("응답을 중단했어요.")).toBeVisible();
  92  |   await expect(page.getByRole("button", { name: "전송" })).toBeVisible();
  93  | });
  94  | 
  95  | test("자동 스크롤: 따라 내려가다가, 위로 올리면 멈추고 버튼으로 복귀한다", async ({ page }) => {
  96  |   await openChat(page);
  97  |   await say(page, "/long");
  98  |   await expect(page.getByText("긴 응답 테스트 문장이에요.").first()).toBeVisible({ timeout: 10_000 });
  99  | 
  100 |   // 1) 스트리밍 중 바닥을 유지
  101 |   await expect.poll(() => distanceFromBottom(page), { timeout: 5_000 }).toBeLessThan(80);
  102 | 
  103 |   // 2) 위로 스크롤하면 더 이상 끌려 내려가지 않고 버튼이 나타남
  104 |   await page.getByTestId("chat-scroller").hover();
  105 |   await page.mouse.wheel(0, -1500);
  106 |   const jump = page.getByRole("button", { name: "맨 아래로 이동" });
  107 |   await expect(jump).toBeVisible();
  108 |   const before = await page.getByTestId("chat-scroller").evaluate((el) => el.scrollTop);
  109 |   await page.waitForTimeout(600);
  110 |   const after = await page.getByTestId("chat-scroller").evaluate((el) => el.scrollTop);
  111 |   expect(Math.abs(after - before)).toBeLessThan(5);
  112 | 
  113 |   // 3) 버튼을 누르면 바닥으로 복귀
  114 |   await jump.click();
  115 |   await expect.poll(() => distanceFromBottom(page)).toBeLessThan(80);
  116 |   await expect(jump).toBeHidden();
  117 | });
  118 | 
  119 | test("관리: 대화 초기화와 캐릭터 삭제", async ({ page }) => {
  120 |   await openChat(page);
  121 |   await say(page, "안녕");
  122 |   await expect(page.getByText("기다릴게.")).toBeVisible({ timeout: 10_000 });
  123 | 
  124 |   await page.goto("/characters/demo-1/manage"); // 새로고침과 같아 메모리 상태는 초기화됨
  125 |   await page.getByRole("button", { name: "캐릭터 삭제" }).click();
  126 |   await page.getByRole("button", { name: "삭제하기" }).click();
  127 |   await expect(page).toHaveURL(/\/characters$/);
  128 |   await expect(page.getByText("아직 캐릭터가 없어요")).toBeVisible();
  129 | });
  130 | 
```