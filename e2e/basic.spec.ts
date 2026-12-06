import { test, expect } from "@playwright/test";

test("처음 주소는 로그인 화면으로 가고, 로그인하면 캐릭터 목록 URL로 이동한다", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "나의 캐릭터" })).toBeVisible();

  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).toHaveURL(/\/characters$/);
  await expect(page.getByText("다시 이야기할 이야기")).toBeVisible();
  await expect(page.getByText("강현우")).toBeVisible();
});

test("브라우저 뒤로가기가 화면 이동과 일치한다", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "로그인" }).click();
  await page.getByText("강현우").click();
  await expect(page).toHaveURL(/\/characters\/demo-1$/);

  await page.goBack();
  await expect(page).toHaveURL(/\/characters$/);
});

test("없는 캐릭터 주소는 목록으로 돌아간다", async ({ page }) => {
  await page.goto("/characters/없는-id/chat");
  await expect(page).toHaveURL(/\/characters$/);
});
