import { test, expect } from "@playwright/test"
import { setupMockApi, ROLE_USERS } from "./helpers/mockApi"

test.describe("v1.0: Profil utilizator (/profile) și Rapoarte + Export CSV (/reports)", () => {
  test("V1-01: Actualizare profil și schimbare parolă din /profile", async ({ page }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })
    await page.goto("/profile")

    await expect(page.getByRole("heading", { name: "Profil și securitate cont" })).toBeVisible()
    await page.locator("#profile-first-name").fill("Mihai")
    await page.locator("#profile-last-name").fill("Ionescu")
    await page.getByRole("button", { name: "Salvează modificările" }).click()
    await expect(page.getByText("Mihai Ionescu").first()).toBeVisible()

    await page.locator("#current-password").fill("Password123!")
    await page.locator("#new-password").fill("NewSecure2026!")
    await page.locator("#confirm-password").fill("NewSecure2026!")
    await page.getByRole("button", { name: "Actualizează parola" }).click()
    await expect(page.getByText(/Parola a fost schimbată/i).first()).toBeVisible()
  })

  test("V1-02: Vizualizare statistici și export CSV din /reports", async ({ page }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.ADMINISTRATOR })
    await page.goto("/reports")

    await expect(page.getByRole("heading", { name: "Rapoarte și export date" })).toBeVisible()
    await expect(page.getByText("Stație GPU NVIDIA RTX 4090 Deep Learning")).toBeVisible()

    const downloadPromise = page.waitForEvent("download")
    await page.getByRole("button", { name: "Exportă CSV" }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toContain("raport_rezervari")
  })
})
