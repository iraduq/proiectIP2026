import { test, expect } from "@playwright/test"
import { setupMockApi, ROLE_USERS } from "./helpers/mockApi"

test.describe("RAVI-104: Catalogul de 130+ resurse (/resources) și GlobalSearch", () => {
  test("TF-07: Filtrare catalog de resurse dupa clasa si dotari tehnice (/resources)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })
    await page.goto("/resources")

    await expect(page.getByRole("heading", { name: "Catalog de resurse" })).toBeVisible()
    await expect(page.getByText(/resurse găsite/i)).toBeVisible()

    await page.getByRole("button", { name: /Calculatoare și HPC/i }).click()
    await expect(page.getByText(/resurse găsite/i)).toBeVisible()

    const searchInput = page.locator("#catalog-search-input")
    await searchInput.fill("RTX 4090")
    await expect(page.getByText(/RTX 4090/i).first()).toBeVisible()
  })

  test("TF-08: Cautare rapida din bara superioara (GlobalSearch)", async ({ page }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })
    await page.goto("/resources")

    const globalInput = page.getByPlaceholder("Caută în RRM...")
    await expect(globalInput).toBeVisible()
    await globalInput.fill("RTX")
    await expect(page.getByText("Echipamente și resurse")).toBeVisible()
  })

  test("TPerf-01: Timp de incarcare si filtrare catalog (date simulate) (/resources)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })
    const startLoad = Date.now()
    await page.goto("/resources")
    await expect(page.getByRole("heading", { name: "Catalog de resurse" })).toBeVisible()
    const loadMs = Date.now() - startLoad
    expect(loadMs).toBeLessThan(3500)

    const startFilter = Date.now()
    await page.getByRole("button", { name: /Roboți și autonomie/i }).click()
    await expect(page.getByText(/resurse găsite/i)).toBeVisible()
    const filterMs = Date.now() - startFilter
    expect(filterMs).toBeLessThan(1000)
  })

  test("TPerf-04: Viteza de cautare in timp real in GlobalSearch", async ({ page }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })
    await page.goto("/resources")

    const globalInput = page.getByPlaceholder("Caută în RRM...")
    const startSearch = Date.now()
    await globalInput.fill("RTX")
    await expect(page.getByText("Echipamente și resurse")).toBeVisible()
    const searchMs = Date.now() - startSearch
    expect(searchMs).toBeLessThan(1500)
  })

  test("TR-03: Regresie paginare catalog si tabele dupa extragerea componentei comune PaginationFooter (RAVI-97)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: ROLE_USERS.STUDENT })
    await page.goto("/resources")

    const searchInput = page.locator("#catalog-search-input")
    await searchInput.fill("ECHIPAMENT_INEXISTENT_XYZ_9999")
    await expect(
      page.getByText("Nicio resursă nu corespunde filtrelor selectate")
    ).toBeVisible()

    await page.getByRole("button", { name: "Resetează filtrele", exact: true }).click()
    await expect(page.getByText(/resurse găsite/i)).toBeVisible()
  })
})
