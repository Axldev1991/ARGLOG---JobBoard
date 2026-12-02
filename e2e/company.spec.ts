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

    test("creates a new job offer from /jobs/new", async ({ page }) => {
        const uniqueTitle = `Supervisor E2E ${Date.now()}`;

        await page.goto("/login");
        await page.locator('input[name="identifier"]').fill("tech@corp.com");
        await page.locator('input[name="password"]').fill("axlrose91");
        await page.getByRole("main").getByRole("button", { name: "Ingresar" }).click();
        await expect(page).toHaveURL(/\/dashboard/);

        await page.goto("/jobs/new");
        await page.locator('input[name="title"]').fill(uniqueTitle);
        await page.locator('input[name="location"]').fill("Buenos Aires");

        const editor = page.locator(".ProseMirror").first();
        await editor.click();
        await editor.fill("Buscamos supervisor con experiencia comprobable en depósitos y logística.");

        await page.getByRole("button", { name: /Publicar Oferta|Guardar/i }).click();

        await expect(page).toHaveURL(/\/dashboard/);
        await expect(page.getByText(uniqueTitle).last()).toBeVisible();
    });
});
