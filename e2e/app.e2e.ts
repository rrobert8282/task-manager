import { expect, test, type Browser, type Page } from "@playwright/test"

// One fresh account per test, signed in through the form.
async function signUp(browser: Browser, name: string) {
  const context = await browser.newContext(test.info().project.use)
  const page = await context.newPage()
  const id = `${name}${Date.now()}${test.info().project.name}`
  await page.goto("/")
  await page.getByRole("button", { name: "[ register ]" }).click()
  await page.getByPlaceholder("username").fill(id)
  await page.getByPlaceholder("email").fill(`${id}@e2e.test`)
  await page.getByPlaceholder("password").fill("password1")
  await page.getByRole("button", { name: /create account/ }).click()
  await expect(status(page)).toHaveText(/synced/)
  return { page, context, name: id }
}

// Daily is the first list with "+ add", shared the last.
async function addTask(page: Page, title: string, placeholder = "new daily task") {
  const add = page.getByRole("button", { name: "+ add" })
  await (placeholder === "new shared task" ? add.last() : add.first()).click()
  await page.getByPlaceholder(placeholder).fill(title)
  await page.keyboard.press("Enter")
  await page.keyboard.press("Escape")
}

const status = (page: Page) => page.locator(".status-tag")
const row = (page: Page, title: string) => page.locator("li.task", { hasText: title })

test("add, complete and delete a task", async ({ browser }) => {
  const { page } = await signUp(browser, "solo")
  await addTask(page, "water the plants")
  await expect(row(page, "water the plants")).toBeVisible()

  await row(page, "water the plants").locator("button.main").click()
  await expect(row(page, "water the plants").getByText("done")).toBeVisible()
  await expect(page.getByText(/done \/\/ water the plants/i)).toBeVisible() // feed

  const del = row(page, "water the plants").getByRole("button", { name: "Delete" })
  await del.click()
  await expect(row(page, "water the plants").getByRole("button", { name: "Tap again to delete" })).toBeVisible()
  await page.waitForTimeout(2800) // the first tap wears off
  await expect(del).toBeVisible()
  await del.click()
  await row(page, "water the plants").getByRole("button", { name: "Tap again to delete" }).click()
  await expect(row(page, "water the plants")).toHaveCount(0)

  await page.reload()
  await expect(status(page)).toHaveText(/synced/)
  await expect(row(page, "water the plants")).toHaveCount(0)
})

test("a task keeps its description and can edit it", async ({ browser }) => {
  const { page } = await signUp(browser, "desc")
  await page.getByRole("button", { name: "+ add" }).first().click()
  await page.getByPlaceholder("new daily task").fill("call mom")
  await page.getByPlaceholder("description (optional)").fill("ask about the trip")
  await page.keyboard.press("Enter")
  await page.keyboard.press("Escape")
  await expect(status(page)).toHaveText(/synced/)

  await page.reload()
  await row(page, "call mom").getByRole("button", { name: "Details" }).click()
  const field = row(page, "call mom").getByPlaceholder("add a description ↵")
  await expect(field).toHaveValue("ask about the trip")

  await field.fill("ask about the flight")
  await page.keyboard.press("Enter")
  await expect(status(page)).toHaveText(/synced/)
  await page.reload()
  await row(page, "call mom").getByRole("button", { name: "Details" }).click()
  await expect(row(page, "call mom").getByPlaceholder("add a description ↵")).toHaveValue("ask about the flight")
})

test("works offline and syncs when the network comes back", async ({ browser }) => {
  const { page, context } = await signUp(browser, "offline")
  await addTask(page, "sync me later")
  await expect(status(page)).toHaveText(/synced/)

  await context.setOffline(true)
  await page.evaluate(() => window.dispatchEvent(new Event("offline")))
  await addTask(page, "written offline")
  await row(page, "sync me later").locator("button.main").click()
  await expect(row(page, "written offline").getByText("queued")).toBeVisible()
  await expect(status(page)).toHaveText("○2 queued")

  await context.setOffline(false)
  await page.evaluate(() => window.dispatchEvent(new Event("online")))
  await expect(status(page)).toHaveText(/synced/)
  await expect(row(page, "written offline").getByText("queued")).toHaveCount(0)

  await page.reload() // what the server now holds
  await expect(row(page, "written offline")).toBeVisible()
  await expect(row(page, "sync me later").getByText("done")).toBeVisible()
})

test("buddies see shared tasks", async ({ browser }) => {
  const a = await signUp(browser, "ann")
  const b = await signUp(browser, "ben")
  await a.page.getByRole("button", { name: "[ new code ]" }).click()
  const code = (await a.page.locator("button[title=copy]").textContent())!.trim()
  await b.page.getByPlaceholder("paste a code").fill(code)
  await b.page.getByRole("button", { name: "[ link ]" }).click()
  await expect(b.page.getByRole("heading", { name: new RegExp(`link // ${a.name}`) })).toBeVisible()

  await a.page.reload() // Ann learns of the link on her next sync
  await expect(a.page.getByRole("heading", { name: new RegExp(`link // ${b.name}`) })).toBeVisible()
  await addTask(a.page, "paint the fence", "new shared task")
  await expect(row(b.page, "paint the fence")).toBeVisible({ timeout: 40_000 }) // within one poll
})

test("store previews and equips", async ({ browser }) => {
  const { page } = await signUp(browser, "shop")
  await page.getByRole("button", { name: "[ store ]" }).click()
  const ice = page.locator(".store .row", { hasText: "ice" })
  await ice.click()
  if (test.info().project.name === "phone") await ice.click() // first tap previews
  await expect(ice.getByText("active")).toBeVisible()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "ice")

  // Picking a scene previews it (on phones the first tap, without buying)
  await page.locator(".store .row", { hasText: "reef" }).click()
  await expect(page.locator(".readout dd", { hasText: "//" }).last()).toHaveText("// Reef")
})

test("switching the scene off leaves no frozen frame behind", async ({ browser }) => {
  const { page } = await signUp(browser, "off")
  await page.getByRole("button", { name: "[ store ]" }).click()
  const off = page.locator(".store .row", { hasText: "off" })
  await off.click()
  if (test.info().project.name === "phone") await off.click()
  await expect(off.getByText("active")).toBeVisible()
  await page.getByRole("button", { name: /close/ }).click()

  await addTask(page, "progress moves") // the day's progress changes, which redraws the scene
  await row(page, "progress moves").locator("button.main").click()
  await expect(row(page, "progress moves").getByText("done")).toBeVisible()
  const drawn = await page.locator("canvas.scene").first().evaluate((c: HTMLCanvasElement) =>
    c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0))
  expect(drawn).toBe(false)
})
