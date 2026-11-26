import { test, expect } from "@playwright/test"
import { setupMockApi, ROLE_USERS } from "./helpers/mockApi"

test.describe("RAVI-105: Detaliu resursă (/resources/:id), calendar și plafon cotă", () => {
  test("TF-09: Verificare calendar disponibilitate pe ore si creare rezervare (/resources/:id)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT, activeQuotaCount: 1 })
    await page.goto("/resources/1")

    await expect(page.getByText("Interval selectat")).toBeVisible()
    await expect(page.getByRole("button", { name: "Pe ore (1–8 ore)" })).toBeVisible()

    await page
      .getByPlaceholder(/Descrie pe scurt scopul rezervării/i)
      .fill("Antrenare rețea neuronală pentru lucrarea de licență")

    await page.getByRole("button", { name: "Continuă cu rezervarea" }).click()
    await expect(page).toHaveURL(/\/reservations$/)
  })

  test("TF-10: Blocare rezervare la suprapunere pe sloturi deja ocupate (Scenariu negativ)", async ({
    page,
  }) => {
    await setupMockApi(page, {
      initialUser: ROLE_USERS.STUDENT,
      activeQuotaCount: 1,
      slotConflictOnHour10: true,
    })
    await page.goto("/resources/1")

    await page.getByRole("button", { name: "Continuă cu rezervarea" }).click()
    await expect(page).toHaveURL(/\/resources\/1$/)
    await expect(page.getByText(/Conflict|ocupat|suprapune/i).first()).toBeVisible()
  })

  test("TF-11: Afisare QuotaLimitModal la atingerea plafonului de rezervari (Valori-limita)", async ({
    page,
  }) => {
    await setupMockApi(page, {
      initialUser: ROLE_USERS.STUDENT,
      activeQuotaCount: 4,
      maxQuotaLimit: 4,
    })
    await page.goto("/resources/1")

    await page.getByRole("button", { name: "Continuă cu rezervarea" }).click()
    await expect(page.getByText(/Plafon|cotă|rezervări active/i).first()).toBeVisible()
  })

  test("TU-01: Gasirea unui echipament si initierea unei rezervari in maximum 3 pasi", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT, activeQuotaCount: 1 })

    // Pasul 1: Căutare în catalog
    await page.goto("/resources")
    await page.locator("#catalog-search-input").fill("RTX 4090")

    // Pasul 2: Deschidere detaliu resursă
    await page.goto("/resources/1")
    await expect(page.getByText("Interval selectat")).toBeVisible()

    // Pasul 3: Trimitere rezervare
    await page.getByRole("button", { name: "Continuă cu rezervarea" }).click()
    await expect(page).toHaveURL(/\/reservations$/)
  })

  test("TU-03: Claritatea feedback-ului vizual pentru sloturi ocupate si plafon atins", async ({
    page,
  }) => {
    await setupMockApi(page, {
      initialUser: ROLE_USERS.STUDENT,
      activeQuotaCount: 4,
      maxQuotaLimit: 4,
    })
    await page.goto("/resources/1")

    await page.getByRole("button", { name: "Pe mai multe zile" }).click()
    await expect(page.getByText("Selectat").first()).toBeVisible()

    await page.getByRole("button", { name: "Continuă cu rezervarea" }).click()
    await expect(page.getByText(/Plafon|cotă|rezervări active/i).first()).toBeVisible()
  })
})
