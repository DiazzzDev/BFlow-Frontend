import { expect, test } from "./fixtures";

import { hasCredentials } from "./authenticated";

test.describe("dashboard wallets and quick register", () => {
	test.skip(!hasCredentials, "Set TEST_USER_EMAIL, TEST_USER_PASSWORD, VITE_COGNITO_CLIENT_ID, and VITE_COGNITO_REGION to run authenticated E2E tests.");

    test.beforeEach(async ({ page }) => {
		await page.goto("/app/dashboard");
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    test("defaults quick register to expense", async ({ page }) => {
        await expect(page.getByRole("tab", { name: /^(gasto|expense)$/i })).toHaveAttribute("aria-selected", "true");
        await expect(page.getByRole("button", { name: /guardar gasto|save expense/i })).toBeVisible();
    });

    test("changes the save action and blue color when income is selected", async ({ page }) => {
        await page.getByRole("tab", { name: /^(ingreso|income)$/i }).click();
        const save = page.getByRole("button", { name: /guardar ingreso|save income/i });
        await expect(save).toBeVisible();
        await expect(save).toHaveClass(/bg-info/);
    });

    test("posts quick income to the income endpoint", async ({ page }) => {
        await page.route("**/api/v1/incomes/quick", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) }));
        await page.getByRole("tab", { name: /^(ingreso|income)$/i }).click();
        await page.getByLabel(/monto|amount/i).fill("12.50");
        const request = page.waitForRequest((candidate) => candidate.url().includes("/api/v1/incomes/quick") && candidate.method() === "POST");
        await page.getByRole("button", { name: /guardar ingreso|save income/i }).click();
        expect((await request).postDataJSON()).toEqual({ amount: 12.5 });
    });

    test("shows the wallet strip only when there are multiple wallets", async ({ page }) => {
        const walletCards = page.locator("section").filter({ has: page.getByRole("heading", { name: /my accounts|mis cuentas/i }) });
        const names = await page.locator("article h3").allTextContents();
        if (names.length > 1) { await expect(walletCards).toBeVisible(); }
        else { await expect(walletCards).toHaveCount(0); }
    });

    test("updates the default wallet through the default endpoint", async ({ page }) => {
        let requestUrl = "";
        await page.route("**/api/v1/wallets/*/default", async (route) => {
            requestUrl = route.request().url();
            await route.fulfill({ status: 204 });
        });
        const star = page.getByRole("button", { name: /usar .* para registro rápido|use .* for quick register/i }).first();
        test.skip(!(await star.isVisible().catch(() => false)), "Requires an additional owned wallet.");
        await star.click();
        await expect.poll(() => requestUrl).toContain("/default");
    });
});
