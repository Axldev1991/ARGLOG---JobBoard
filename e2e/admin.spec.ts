import { test, expect } from "@playwright/test";

test.describe("Admin Dashboard Flow", () => {
    test("logs in as admin, switches views, and paginates candidates", async ({ page }) => {
        await page.goto("/login");

        await page.locator('input[name="identifier"]').fill("admin@jobboard.com");
        await page.locator('input[name="password"]').fill("admin123");
        await page.getByRole("main").getByRole("button", { name: "Ingresar" }).click();

        await expect(page).toHaveURL(/\/admin\/dashboard/);
        await expect(page.getByRole("heading", { name: "Panel de Control" })).toBeVisible();

        // Switch to Candidatos view
        await page.getByRole("link", { name: /Candidatos/ }).first().click();
        await expect(page).toHaveURL(/view=candidates/);
        await expect(page.getByText("Listado de Candidatos")).toBeVisible();

        // Verify SQL pagination (50 seeded candidates -> 3 pages of 20)
        await expect(page.getByText(/Página 1 de 3/)).toBeVisible();
        await page.getByRole("link", { name: "Siguiente" }).click();
        await expect(page).toHaveURL(/page=2/);
        await expect(page.getByText(/Página 2 de 3/)).toBeVisible();

        // Switch to Habilidades (tags) and Ofertas (jobs)
        await page.getByRole("link", { name: /Habilidades/ }).first().click();
        await expect(page).toHaveURL(/view=tags/);
        await expect(page.getByText("Diccionario de Habilidades")).toBeVisible();

        await page.getByRole("link", { name: /Ofertas/ }).first().click();
        await expect(page).toHaveURL(/view=jobs/);
    });
});
