import { expect, test, type Browser, type Page } from "@playwright/test"

export const PASSWORD = "orbit kettle mango 42"

// One fresh account per test, signed in through the form.
export async function signUp(browser: Browser, name: string) {
  const context = await browser.newContext(test.info().project.use)
  const page = await context.newPage()
  const id = `${name}${Date.now()}${test.info().project.name}`
  await page.goto("/")
  await page.getByRole("button", { name: "[ register ]" }).click()
  await page.getByPlaceholder("username").fill(id)
  await page.getByPlaceholder("email").fill(`${id}@e2e.test`)
  await page.getByPlaceholder("password").fill(PASSWORD)
  await page.getByRole("button", { name: /create account/ }).click()
  await expect(status(page)).toHaveText(/synced/)
  return { page, context, name: id }
}

// Daily is the first list with "+ add", shared the last.
export async function addTask(page: Page, title: string, placeholder = "new daily task") {
  const add = page.getByRole("button", { name: "+ add" })
  await (placeholder === "new shared task" ? add.last() : add.first()).click()
  await page.getByPlaceholder(placeholder).fill(title)
  await page.keyboard.press("Enter")
  await page.keyboard.press("Escape")
}

export const status = (page: Page) => page.locator(".status-tag")
export const row = (page: Page, title: string) => page.locator("li.task", { hasText: title })
