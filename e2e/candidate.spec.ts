import { test, expect } from "@playwright/test";

test.describe("Candidate Dashboard & Apply Flow", () => {
    test("logs in, updates profile headline, and views applications tab", async ({ page }) => {
        await page.goto("/login");
        await page.locator('input[name="identifier"]').fill("candidate1@test.com");
        await page.locator('input[name="password"]').fill("axlrose91");
        await page.getByRole("main").getByRole("button", { name: "Ingresar" }).click();

        await expect(page).toHaveURL(/\/dashboard/);

        const headlineInput = page.locator('input[name="headline"]');
        await expect(headlineInput).toBeVisible();
        await headlineInput.fill("Operador Logístico E2E");
        await page.getByRole("button", { name: /Guardar/i }).click();

        // Navigate to Postulaciones tab
        await page.getByRole("link", { name: "Postulaciones" }).click();
        await expect(page).toHaveURL(/tab=applications/);
    });

    test("candidate can open a job detail and see apply control", async ({ page }) => {
        await page.goto("/login");
        await page.locator('input[name="identifier"]').fill("candidate1@test.com");
        await page.locator('input[name="password"]').fill("axlrose91");
        await page.getByRole("main").getByRole("button", { name: "Ingresar" }).click();
        await expect(page).toHaveURL(/\/dashboard/);

        await page.goto("/");
        await page.locator('a[href^="/jobs/"]').first().click();
        await expect(page).toHaveURL(/\/jobs\/\d+/);

        const applyOrApplied = page.getByRole("button", { name: /Postularme ahora|Postulado/i });
        await expect(applyOrApplied).toBeVisible();
    });
});
