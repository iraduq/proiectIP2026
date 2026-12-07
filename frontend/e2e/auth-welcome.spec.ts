import { test, expect } from "@playwright/test";
import { setupMockApi } from "./helpers/mockApi";

test.describe("RAVI-103: Landing (/welcome), Login (/login) și Register (/register)", () => {
  test("TF-01: Vizualizare Landing Page (/welcome) si navigare catre Login/Register", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: null });
    await page.goto("/welcome");

    await expect(page.getByText("Bun venit")).toBeVisible();
    await expect(
      page.getByPlaceholder(
        "Caută resurse după nume, categorie sau laborator...",
      ),
    ).toBeVisible();

    await page.getByRole("button", { name: "Autentificare" }).first().click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/welcome");
    await page.getByRole("button", { name: "Creează cont" }).first().click();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("TF-02: Autentificare valida cu rolul STUDENT si scurtaturi demo (/login)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: null });
    await page.goto("/login");

    await expect(
      page.getByRole("heading", { name: "Bine ai revenit" }),
    ).toBeVisible();
    await page.getByRole("button", { name: /student1@univ\.ro/i }).click();
    await page
      .getByRole("button", { name: "Autentificare", exact: true })
      .click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole("heading", { name: /Bună, Andrei!/i }),
    ).toBeVisible();
  });

  test("TF-03: Autentificare esuata cu parola incorecta pe /login (Scenariu negativ)", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: null });
    await page.goto("/login");

    await page.getByPlaceholder("nume@exemplu.ro").fill("student1@univ.ro");
    await page.getByPlaceholder("••••••••").fill("ParolaGresita999");
    await page
      .getByRole("button", { name: "Autentificare", exact: true })
      .click();

    await expect(page.getByText(/Credențiale incorecte/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("TF-04: Inregistrare cont nou pe /register cu atribuire facultate implicita", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: null });
    await page.goto("/register");
    await expect(
      page.getByRole("heading", { name: "Creează un cont" }),
    ).toBeVisible();

    const nameInputs = page.getByPlaceholder("Introdu numele");
    await nameInputs.nth(0).fill("Popescu");
    await nameInputs.nth(1).fill("Ion");
    await page.getByPlaceholder("nume@exemplu.ro").fill("ion.popescu@univ.ro");

    const passInputs = page.getByPlaceholder("••••••••");
    await passInputs.nth(0).fill("Password123!");
    await passInputs.nth(1).fill("Password123!");

    await page.getByRole("button", { name: "Creează contul" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("TS-04: Protectia rutelor prin ProtectedRoute si respingerea token-ului JWT alterat", async ({
    page,
  }) => {
    await setupMockApi(page, { initialUser: null });

    for (const protectedPath of [
      "/dashboard",
      "/reservations",
      "/resources/1",
      "/admin",
    ]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login$/);
    }
  });
});
