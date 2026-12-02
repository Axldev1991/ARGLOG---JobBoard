import { test, expect } from "@playwright/test";

test.describe("Public Job Board", () => {
    test("displays seeded jobs and navigates to job detail", async ({ page }) => {
        await page.goto("/");

        await expect(page).toHaveTitle(/ArLog Jobs/);

        const firstJobLink = page.locator('a[href^="/jobs/"]').first();
        await expect(firstJobLink).toBeVisible();
        await firstJobLink.click();

        await expect(page).toHaveURL(/\/jobs\/\d+/);
    });

    test("redirects unauthenticated users away from protected dashboards", async ({ page }) => {
        await page.goto("/dashboard");
        await expect(page).toHaveURL(/\/login/);
    });
});
