import { test, expect } from "@playwright/test";

test.describe("Company Dashboard Flow", () => {
    test("logs in as active company and searches candidates", async ({ page }) => {
        await page.goto("/login");

        await page.locator('input[name="identifier"]').fill("tech@corp.com");
        await page.locator('input[name="password"]').fill("axlrose91");
        await page.getByRole("main").getByRole("button", { name: "Ingresar" }).click();

        await expect(page).toHaveURL(/\/dashboard/);

        await page.getByRole("link", { name: "Buscar Candidatos" }).click();
        await expect(page).toHaveURL(/tab=candidates/);

        // Candidate cards from seed should render cleanly
        await expect(page.getByText(/candidato/i).first()).toBeVisible();
    });
});
