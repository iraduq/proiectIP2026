import { test, expect } from "@playwright/test"
import { setupMockApi, ROLE_USERS } from "./helpers/mockApi"

test.describe("RAVI-106: Dashboard (/dashboard) și Gestiune rezervări (/reservations)", () => {
  test("TF-12: Panoul de bord afiseaza salutul, rezervarile studentului si actiunea de rezervare", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT, activeQuotaCount: 2 })
    await page.goto("/dashboard")

    await expect(page.getByRole("heading", { name: /Bună, Andrei!/i })).toBeVisible()
    await expect(page.getByText(/Stație GPU NVIDIA RTX 4090/).first()).toBeVisible()
    await expect(page.getByText(/Osciloscop Digital Keysight/).first()).toBeVisible()
    await page.getByRole("button", { name: /Rezervare nouă/i }).click()
    await expect(page).toHaveURL(/\/resources$/)
  })

  test("TF-13: Responsabilul consemneaza returul fizic cu stare Defect (/reservations)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/reservations")
    await page.getByRole("button", { name: /Aprobare și gestiune cereri/ }).click()

    await page.getByRole("button", { name: "Confirmă retur" }).click()
    await page.getByRole("combobox").last().selectOption("DEFECTA")
    await page.getByPlaceholder(/Consemnați starea la primire/).fill("Ventilator blocat")

    const returned = page.waitForRequest((r) => r.url().includes("/api/reservations/101/return"))
    await page.getByRole("button", { name: "Confirmă returul" }).click()
    const query = new URL((await returned).url()).searchParams
    expect(query.get("stare_echipament")).toBe("DEFECTA")
    expect(query.get("observatii")).toBe("Ventilator blocat")
    await expect(page.getByText("Finalizată / returnată")).toBeVisible()
  })

  test("TU-02: Paginile publice pastreaza titlurile din design (alinierea vizuala cu Figma se verifica manual)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: null })
    await page.goto("/welcome")
    await expect(page.getByRole("heading", { name: /Resursele potrivite/ })).toBeVisible()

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
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))

    const pages: [string, string | RegExp][] = [
      ["/welcome", /Resursele potrivite/],
      ["/dashboard", /Bună, Andrei!/],
      ["/resources", "Catalog de resurse"],
      ["/reservations", "Gestiune rezervări echipamente"],
    ]
    for (const [route, title] of pages) {
      await page.goto(route)
      await expect(page.getByRole("heading", { name: title }).first(), route).toBeVisible()
    }
    expect(errors).toEqual([])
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
