import { expect, test } from "@playwright/test"
import { PASSWORD, signUp } from "./helpers"

test("a weak password is refused when registering", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "[ register ]" }).click()
  await page.getByPlaceholder("username").fill("weak")
  await page.getByPlaceholder("email").fill("weak@e2e.test")
  await page.getByPlaceholder("password").fill("short")
  await page.getByRole("button", { name: /create account/ }).click()
  await expect(page.locator(".alert")).toContainText("12 to 72 characters")
})

test("deleting the account asks for the password, then signs out for good", async ({ browser }) => {
  const { page, name } = await signUp(browser, "leaver")
  await page.getByRole("button", { name: "[ settings ]" }).click()
  await page.getByRole("button", { name: "[ delete account ]" }).click()

  const confirm = page.getByPlaceholder("type your password")
  await confirm.fill("wrong")
  await page.getByRole("button", { name: "[ delete forever ]" }).click()
  await expect(page.locator(".settings [role=alert]")).toContainText("nothing was deleted")
  await confirm.fill(PASSWORD)
  await page.getByRole("button", { name: "[ delete forever ]" }).click()

  await page.getByPlaceholder("email").fill(`${name}@e2e.test`)
  await page.getByPlaceholder("password").fill(PASSWORD)
  await page.getByRole("button", { name: /sign in/ }).last().click()
  await expect(page.locator(".alert")).toHaveText("! invalid email or password")
})

// The tests have no mailbox: the answers of the API are faked here, tests/account.test.ts covers the real ones.
test("asks for a reset link", async ({ page }) => {
  await page.route("**/api/auth/forgot", route => route.fulfill({ json: { ok: true } }))
  await page.goto("/")
  await page.getByRole("button", { name: "forgot password?" }).click()
  await page.getByPlaceholder("email").fill("ana@e2e.test")
  await page.getByRole("button", { name: /send link/ }).click()
  await expect(page.getByRole("status")).toContainText("check your email")
})

test("a used reset link says so, even when signed in, and leaves the session alone", async ({ browser }) => {
  const { page } = await signUp(browser, "resetter")
  await page.goto("/#reset=used")
  await page.reload()
  await page.getByPlaceholder("password").fill(PASSWORD)
  await page.getByRole("button", { name: /save/ }).click()
  await expect(page.locator(".alert")).toContainText("already used")
  await page.getByRole("button", { name: "[ sign in ]" }).click()
  await expect(page.getByRole("button", { name: "[ settings ]" })).toBeVisible()
})
