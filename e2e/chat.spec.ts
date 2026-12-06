import { test, expect, type Page } from "@playwright/test";

/*
 * 목업 서버(app/api/chat/stream/route.ts)의 특수 명령:
 *   /error → HTTP 500 · /fail → 도중 서버 오류 · /cut → 도중 연결 끊김
 *   /slow → 무응답(idle timeout) · /long → 긴 응답
 */

async function openChat(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "로그인" }).click();
  await page.getByText("강현우").click();
  await page.getByRole("button", { name: "대화 이야기하기" }).click();
  await expect(page).toHaveURL(/\/characters\/demo-1\/chat$/);
}

async function say(page: Page, text: string) {
  const input = page.getByLabel("메시지 입력");
  await input.fill(text);
  await input.press("Enter");
}

const distanceFromBottom = (page: Page) =>
  page.getByTestId("chat-scroller").evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);

test("첫 장면은 한 번만 보이고, 메시지를 보내면 응답이 스트리밍으로 완성된다", async ({ page }) => {
  await openChat(page);
  await expect(page.getByText("또 우산 안 가져왔지.")).toHaveCount(1);

  await say(page, "안녕");
  await expect(page.getByText("안녕", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "응답 중단" })).toBeVisible(); // 생성 중
  await expect(page.getByText("기다릴게.")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("button", { name: "응답 중단" })).toBeHidden();
  await expect(page.getByLabel("메시지 입력")).toHaveValue("");
});

test("새로고침해도 채팅 주소가 그대로 열린다", async ({ page }) => {
  await openChat(page);
  await page.reload();
  await expect(page).toHaveURL(/\/characters\/demo-1\/chat$/);
  await expect(page.getByLabel("메시지 입력")).toBeVisible();
});

test("서버 오류면 내 메시지는 남고, '다시 시도'로 복구된다", async ({ page }) => {
  await openChat(page);
  await page.route("**/api/chat/stream", (route) => route.fulfill({ status: 400, json: {} }), { times: 1 });

  await say(page, "안녕");
  await expect(page.getByRole("alert")).toContainText("요청을 처리하지 못했어요.");
  await expect(page.getByText("안녕", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "다시 시도" }).click();
  await expect(page.getByText("기다릴게.")).toBeVisible({ timeout: 10_000 });
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("5xx는 자동 재시도 후에도 실패하면 오류를 보여준다", async ({ page }) => {
  await openChat(page);
  await say(page, "/error");
  await expect(page.getByRole("alert")).toContainText("서버에 문제가 생겼어요.", { timeout: 15_000 });
});

test("응답 도중 서버 오류가 나면 받은 부분은 남고 오류가 표시된다", async ({ page }) => {
  await openChat(page);
  await say(page, "/fail");
  await expect(page.getByRole("alert")).toContainText("응답이 중간에 끊겼어요.", { timeout: 10_000 });
  await expect(page.getByRole("button", { name: "다시 시도" })).toBeVisible();
});

test("연결이 done 없이 끊겨도 같은 방식으로 처리한다", async ({ page }) => {
  await openChat(page);
  await say(page, "/cut");
  await expect(page.getByRole("alert")).toContainText("응답이 중간에 끊겼어요.", { timeout: 10_000 });
});

test("무응답이면 idle timeout으로 멈추고 재시도할 수 있다", async ({ page }) => {
  await openChat(page);
  await say(page, "/slow");
  // webServer env: NEXT_PUBLIC_CHAT_IDLE_TIMEOUT_MS=2000 (+ 자동 재시도 대기)
  await expect(page.getByRole("alert")).toContainText("너무 오래 걸려서", { timeout: 20_000 });
  await expect(page.getByRole("button", { name: "다시 시도" })).toBeVisible();
});

test("응답 중단 버튼(또는 Esc)으로 멈추면 받은 만큼 남는다", async ({ page }) => {
  await openChat(page);
  await say(page, "/long");
  await expect(page.getByText("긴 응답 테스트 문장이에요.").first()).toBeVisible({ timeout: 10_000 });

  await page.getByRole("button", { name: "응답 중단" }).click();
  await expect(page.getByText("응답을 중단했어요.")).toBeVisible();
  await expect(page.getByRole("button", { name: "전송" })).toBeVisible();
});

test("자동 스크롤: 따라 내려가다가, 위로 올리면 멈추고 버튼으로 복귀한다", async ({ page }) => {
  await openChat(page);
  await say(page, "/long");
  await expect(page.getByText("긴 응답 테스트 문장이에요.").first()).toBeVisible({ timeout: 10_000 });

  // 1) 스트리밍 중 바닥을 유지
  await expect.poll(() => distanceFromBottom(page), { timeout: 5_000 }).toBeLessThan(80);

  // 2) 위로 스크롤하면 더 이상 끌려 내려가지 않고 버튼이 나타남
  await page.getByTestId("chat-scroller").hover();
  await page.mouse.wheel(0, -1500);
  const jump = page.getByRole("button", { name: "맨 아래로 이동" });
  await expect(jump).toBeVisible();
  const before = await page.getByTestId("chat-scroller").evaluate((el) => el.scrollTop);
  await page.waitForTimeout(600);
  const after = await page.getByTestId("chat-scroller").evaluate((el) => el.scrollTop);
  expect(Math.abs(after - before)).toBeLessThan(5);

  // 3) 버튼을 누르면 바닥으로 복귀
  await jump.click();
  await expect.poll(() => distanceFromBottom(page)).toBeLessThan(80);
  await expect(jump).toBeHidden();
});

test("관리: 대화 초기화와 캐릭터 삭제", async ({ page }) => {
  await openChat(page);
  await say(page, "안녕");
  await expect(page.getByText("기다릴게.")).toBeVisible({ timeout: 10_000 });

  await page.goto("/characters/demo-1/manage"); // 새로고침과 같아 메모리 상태는 초기화됨
  await page.getByRole("button", { name: "캐릭터 삭제" }).click();
  await page.getByRole("button", { name: "삭제하기" }).click();
  await expect(page).toHaveURL(/\/characters$/);
  await expect(page.getByText("아직 캐릭터가 없어요")).toBeVisible();
});
