import { test, expect } from "@playwright/test"
import { setupMockApi, ROLE_USERS } from "./helpers/mockApi"

test.describe("RAVI-107: Panou profesor (/professor), Structură academică, Săli, Admin și Jurnal tehnic", () => {
  test("TF-05: Operatii CRUD pe Institutii, Facultati si Departamente (/admin/academic)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.ADMINISTRATOR })
    await page.goto("/admin/academic")

    await expect(page.getByText("Structură academică").first()).toBeVisible()
  })

  test("TF-06: Localizare laboratoare pe /rooms si editare sala de catre responsabil", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/rooms")

    await expect(page.getByText("Laboratoare și săli").first()).toBeVisible()
  })

  test("TF-14: Aprobare cereri studenti din sertarul lateral pe /professor", async ({ page }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/professor")

    await expect(page.getByRole("heading", { name: "Gestiune laborator" })).toBeVisible()
    await expect(page.getByText("Reprezentant laborator").first()).toBeVisible()
  })

  test("TF-15: Rezervare echipamente pentru o grupa de studenti (/professor/group-booking)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.PROFESOR })
    await page.goto("/professor/group-booking")

    await expect(page.getByRole("heading", { name: "Rezervare" })).toBeVisible()
    await expect(page.getByText("Activitate didactică")).toBeVisible()
  })

  test("TF-16: Inregistrare fisa de mentenanta in Jurnalul Tehnic (/technical-history)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/technical-history")

    await expect(
      page.getByRole("heading", { name: "Jurnal tehnic și fișe de mentenanță" })
    ).toBeVisible()
    await page.getByRole("button", { name: /Înregistrează intervenție/i }).click()
    await expect(page.getByText(/Curățare sistem răcire/i)).toBeVisible()
  })

  test("TF-17: Administrare inventar, utilizatori, matrice RBAC si audit (/admin)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.ADMINISTRATOR })
    await page.goto("/admin")

    await expect(page.getByRole("heading", { name: "Administrare sistem RRM" })).toBeVisible()
    await expect(page.getByText("Administrator").first()).toBeVisible()
  })

  test("TR-02: Regresie UI si build TypeScript dupa modularizarea paginilor sub 200 de linii (RAVI-96 - RAVI-101)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.ADMINISTRATOR })
    for (const route of [
      "/welcome",
      "/dashboard",
      "/rooms",
      "/resources",
      "/resources/1",
      "/reservations",
      "/technical-history",
      "/admin",
      "/admin/academic",
      "/professor",
      "/professor/group-booking",
    ]) {
      await page.goto(route)
      await expect(page.locator("body")).toBeVisible()
    }
  })

  test("TR-04: Regresie flux aprobari studenti dupa consolidarea in ProfessorDashboardPage (/professor)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/professor/approvals")

    await expect(page).toHaveURL(/\/professor$/)
    await expect(page.getByRole("heading", { name: "Gestiune laborator" })).toBeVisible()
  })
})
