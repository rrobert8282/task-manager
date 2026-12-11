import { expect, test, type Page } from "@playwright/test"
import { addTask, signUp } from "./helpers"

const html = (page: Page) => page.locator("html")
const bg = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg").trim())
const fg = (page: Page) => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--fg-rgb").trim())
const mark = (page: Page) => page.evaluate(() => Object.assign(window, { stillHere: true }))
const reloaded = (page: Page) => page.evaluate(() => !("stillHere" in window))

test("is served over HTTPS, in a secure context, with hardening headers", async ({ page }) => {
  const res = await page.goto("/")
  expect(page.url()).toMatch(/^https:/)
  expect(await page.evaluate(() => isSecureContext)).toBe(true)
  expect(res!.headers()).toMatchObject({ "x-content-type-options": "nosniff", "x-frame-options": "DENY" })
})

test("language and light mode switch on the sign-in screen, without a reload, and stick", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByPlaceholder("email")).toBeVisible()
  await mark(page)

  await page.getByRole("button", { name: "Español" }).click()
  await expect(page.getByPlaceholder("correo")).toBeVisible()
  await expect(html(page)).toHaveAttribute("lang", "es")
  await page.getByRole("button", { name: "claro" }).click()
  await expect(html(page)).toHaveAttribute("data-mode", "light")
  expect(await bg(page)).toBe("rgb(241,238,230)")
  expect(await reloaded(page)).toBe(false)

  // Errors come back in the chosen language
  await page.getByPlaceholder("correo").fill("nobody@e2e.test")
  await page.getByPlaceholder("contraseña").fill("wrong-password")
  await page.getByRole("button", { name: /iniciar sesión/ }).last().click()
  await expect(page.locator(".alert")).toHaveText("! correo o contraseña incorrectos")
  await page.getByRole("button", { name: "English" }).click()
  await expect(page.locator(".alert")).toHaveText("! invalid email or password")

  await page.getByRole("button", { name: "Español" }).click()
  await page.reload()
  await expect(page.getByPlaceholder("correo")).toBeVisible()
  await expect(html(page)).toHaveAttribute("data-mode", "light")
})

test("settings panel: everything applies at once, without a reload", async ({ browser }) => {
  const { page } = await signUp(browser, "prefs")
  await addTask(page, "water the plants")
  await mark(page)

  await page.getByRole("button", { name: "[ settings ]" }).click()
  await page.getByRole("button", { name: "Español" }).click()
  await expect(page.getByRole("button", { name: "[ ajustes ]" })).toBeVisible()
  await expect(page.locator(".feed")).toContainText("nueva // water the plants") // lines already shown change too

  const before = await fg(page)
  await page.getByLabel("brillo de la interfaz").fill("100")
  expect(await fg(page)).not.toBe(before)
  await expect(page.locator(".sample-ui")).toBeVisible()

  await expect(page.locator(".scene.sample canvas")).toHaveCount(1)
  await page.getByLabel("brillo de la escena").fill("0")
  await expect(page.locator(".scene canvas")).toHaveCount(0) // off: nothing drawn, nothing running
  await page.getByLabel("brillo de la escena").fill("80")
  await expect(page.locator(".scene:not(.sample) canvas")).toHaveCount(1)

  await page.getByRole("button", { name: "claro" }).click()
  await expect(html(page)).toHaveAttribute("data-mode", "light")
  expect(await reloaded(page)).toBe(false)

  await page.reload()
  await expect(page.getByRole("button", { name: "[ ajustes ]" })).toBeVisible()
  await page.getByRole("button", { name: "[ ajustes ]" }).click()
  await expect(page.getByLabel("brillo de la interfaz")).toHaveValue("100")
  await expect(page.getByLabel("brillo de la escena")).toHaveValue("80")
  await page.getByRole("button", { name: "[ restablecer ]" }).click()
  await expect(page.getByLabel("brillo de la interfaz")).toHaveValue("50")
})

test("the scene draws in light mode too", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("button", { name: "light" }).click()
  const canvas = page.locator(".scene canvas")
  await expect(canvas).toHaveCount(1)
  // Opaque, in the light background, with darker glyphs on it.
  await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data
    let dark = 0
    for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 500) dark++
    return d[0] === 241 && dark > 100
  })).toBe(true)
})
