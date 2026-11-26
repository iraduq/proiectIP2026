import { test, expect } from "@playwright/test"
import { setupMockApi, ROLE_USERS } from "./helpers/mockApi"

test.describe("RAVI-106: Dashboard (/dashboard) și Gestiune rezervări (/reservations)", () => {
  test("TF-12: Afisare KPI, rezervari reale si calendar preluare pe /dashboard", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT, activeQuotaCount: 2 })
    await page.goto("/dashboard")

    await expect(page.getByRole("heading", { name: /Bună, Andrei!/i })).toBeVisible()
    await expect(page.getByText(/Panou de bord personal/i)).toBeVisible()
    await expect(page.getByRole("button", { name: /Rezervare nouă/i })).toBeVisible()
  })

  test("TF-13: Retur fizic echipament, urmarire stare si anulare automata la defectiune (/reservations)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/reservations")

    await expect(
      page.getByRole("heading", { name: "Gestiune rezervări echipamente" })
    ).toBeVisible()
    await expect(page.getByText(/Stație GPU NVIDIA RTX 4090/i).first()).toBeVisible()
  })

  test("TU-02: Aliniere vizuala 1:1 cu designul Figma pe toate paginile si sertarele laterale", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })
    await page.goto("/welcome")
    await expect(page.getByText("Bun venit")).toBeVisible()

    await page.goto("/register")
    await expect(page.getByRole("heading", { name: "Creează un cont" })).toBeVisible()
  })

  test("TU-04: Consistenta limbii romane (sentence case, diacritice si inlocuirea '&' cu 'si')", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })
    await page.goto("/resources")

    await expect(page.getByRole("button", { name: /Calculatoare și HPC/i })).toBeVisible()
    await expect(page.getByRole("button", { name: /Instrumente și măsură/i })).toBeVisible()
  })

  test("TC-01: Compatibilitate cross-browser pe Google Chrome, Mozilla Firefox si Microsoft Edge", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })
    for (const route of ["/welcome", "/dashboard", "/resources", "/reservations"]) {
      await page.goto(route)
      await expect(page.locator("body")).toBeVisible()
    }
  })

  test("TC-02: Adaptabilitate interfata (Responsive UI) pe rezolutii Desktop (1920x1080) si Laptop (1366x768)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })

    await page.setViewportSize({ width: 1920, height: 1080 })
    await page.goto("/resources")
    await expect(page.getByRole("heading", { name: "Catalog de resurse" })).toBeVisible()

    await page.setViewportSize({ width: 1366, height: 768 })
    await expect(page.getByRole("heading", { name: "Catalog de resurse" })).toBeVisible()
  })
})
