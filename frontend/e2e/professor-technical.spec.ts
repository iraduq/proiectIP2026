import { test, expect } from "@playwright/test"
import { setupMockApi, ROLE_USERS } from "./helpers/mockApi"

test.describe("RAVI-107: Panou profesor (/professor), Structură academică, Săli, Admin și Jurnal tehnic", () => {
  test("TF-05: Creare, editare si stergere institutie in structura academica (/admin/academic)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.ADMINISTRATOR })
    await page.goto("/admin/academic")

    await page.getByRole("button", { name: "Adaugă instituție" }).click()
    await page.getByPlaceholder("ex: UPB").fill("usv")
    await page.getByPlaceholder("ex: București").fill("Suceava")
    await page.getByPlaceholder(/Universitatea Națională/).fill("Universitatea Ștefan cel Mare")
    await page.getByPlaceholder(/Splaiul Independenței/).fill("Strada Universității 13")
    await page.getByRole("button", { name: "Salvează instituția" }).click()
    await expect(page.getByRole("heading", { name: "Universitatea Ștefan cel Mare" })).toBeVisible()
    await expect(page.getByText("USV", { exact: true })).toBeVisible()

    await page.getByTitle("Editează instituția").click()
    await page.getByPlaceholder(/Universitatea Națională/).fill("Universitatea din Suceava")
    await page.getByRole("button", { name: "Salvează instituția" }).click()
    await expect(page.getByRole("heading", { name: "Universitatea din Suceava" })).toBeVisible()

    page.once("dialog", (dialog) => dialog.accept())
    await page.getByTitle("Șterge instituția").click()
    await expect(page.getByText("Nicio instituție găsită.")).toBeVisible()
  })

  test("TF-06: Responsabilul editeaza capacitatea unei sali, restul campurilor sunt blocate (/rooms)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/rooms")

    await page.getByRole("button", { name: "Editare limitată" }).first().click()
    await expect(page.locator("#nume")).toBeDisabled()
    await expect(page.locator("#cod")).toBeDisabled()
    await page.locator("#capacitate").fill("30")

    const saved = page.waitForRequest((r) => r.method() === "PATCH" && r.url().includes("/api/rooms/1"))
    await page.getByRole("button", { name: "Salvează" }).click()
    expect((await saved).postDataJSON()).toEqual({ capacitate: 30, descriere: null })
    await expect(page.locator("#capacitate")).toBeHidden()
  })

  test("TF-14: Aprobarea unei cereri de student din panoul de laborator (/professor)", async ({ page }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/professor")

    await page.getByRole("button", { name: "Examinează cererea" }).click()
    await expect(page.getByText("Măsurători semnal PWM laborator").last()).toBeVisible()

    const approved = page.waitForRequest((r) => r.url().endsWith("/api/reservations/102/approve"))
    await page.getByRole("button", { name: "Aprobă cererea" }).click()
    await approved
    await expect(page.getByText("Rezervarea a fost aprobată")).toBeVisible()
    await expect(page.getByRole("button", { name: "Examinează cererea" })).toHaveCount(0)
  })

  test("TF-15: Profesorul rezerva un echipament pentru activitate didactica (/professor/group-booking)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.PROFESOR })
    await page.goto("/professor/group-booking")

    const submit = page.getByRole("button", { name: "Confirmă și rezervă" })
    await expect(submit).toBeDisabled()
    await page.getByRole("checkbox").last().check()

    const created = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/api/reservations"))
    await submit.click()
    const body = (await created).postDataJSON()
    expect(body.resursa_id).toBe(1)
    expect(Date.parse(body.data_sfarsit) - Date.parse(body.data_inceput)).toBe(4 * 3600_000)
    await expect(page).toHaveURL(/\/reservations$/)
  })

  test("TF-16: Inregistrare fisa de mentenanta in Jurnalul Tehnic (/technical-history)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/technical-history")
    await expect(page.getByText(/Curățare sistem răcire/)).toBeVisible()

    await page.getByRole("button", { name: /Înregistrează intervenție/i }).click()
    await page.getByPlaceholder(/Specificați ce operațiuni/).fill("Înlocuire pastă termică GPU")

    const created = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/api/technical-history"))
    await page.getByRole("button", { name: "Salvează eveniment" }).click()
    expect((await created).postDataJSON()).toMatchObject({ resursa_id: 1, stare_noua: "IN_MENTENANTA" })
    await expect(page.getByText("Înregistrarea a fost adăugată cu succes")).toBeVisible()
    await expect(page.getByText("Înlocuire pastă termică GPU")).toBeVisible()
  })

  test("TF-17: Administratorul vede inventarul si matricea RBAC si dezactiveaza o resursa (/admin)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.ADMINISTRATOR })
    await page.goto("/admin")

    await expect(page.getByRole("heading", { name: "Inventar centralizat" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Matrice roluri RBAC" })).toBeVisible()

    const row = page.getByRole("row").filter({ hasText: "HPC-RTX-4090-01" })
    await row.getByRole("button", { name: "Dezactivează" }).click()
    await expect(row.getByText("Inactiv")).toBeVisible()
  })

  test("TR-02: Regresie UI dupa modularizare: fiecare pagina isi afiseaza titlul, fara erori JavaScript", async ({
    page,
  }) => {
    test.slow()
    await setupMockApi(page, { initialUser: ROLE_USERS.ADMINISTRATOR })
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))

    const pages: [string, string | RegExp][] = [
      ["/welcome", /Resursele potrivite/],
      ["/dashboard", /Bună,/],
      ["/rooms", "Laboratoare și săli de cercetare"],
      ["/resources", "Catalog de resurse"],
      ["/resources/1", /Stație GPU NVIDIA RTX 4090/],
      ["/reservations", "Gestiune rezervări echipamente"],
      ["/technical-history", "Jurnal tehnic și fișe de mentenanță"],
      ["/admin", "Administrare sistem RRM"],
      ["/admin/academic", "Structură academică"],
      ["/professor", "Gestiune laborator"],
      ["/professor/group-booking", "Rezervare"],
    ]
    for (const [route, title] of pages) {
      await page.goto(route)
      await expect(page.getByRole("heading", { name: title }).first(), route).toBeVisible()
    }
    expect(errors).toEqual([])
  })

  test("TR-04: Ruta veche /professor/approvals duce la panou, iar respingerea cere motiv", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.RESPONSABIL_LABORATOR })
    await page.goto("/professor/approvals")
    await expect(page).toHaveURL(/\/professor$/)

    await page.getByRole("button", { name: "Examinează cererea" }).click()
    await page.getByRole("button", { name: "Respinge cererea" }).click()
    await expect(page.getByText("Motivul respingerii este obligatoriu.")).toBeVisible()

    await page.getByPlaceholder("Introduceți motivul respingerii...").fill("Echipament alocat unui laborator")
    const rejected = page.waitForRequest((r) => r.url().includes("/api/reservations/102/reject"))
    await page.getByRole("button", { name: "Respinge cererea" }).click()
    await rejected
    await expect(page.getByText("Rezervarea a fost respinsă.")).toBeVisible()
  })
})
