import { expect, test } from "@playwright/test";

import { hasCredentials, loginForE2E } from "./authenticated";

test.describe("dashboard wallets and quick register", () => {
    test.skip(!hasCredentials, "Set PLAYWRIGHT_E2E_EMAIL and PLAYWRIGHT_E2E_PASSWORD to run authenticated E2E tests.");

    test.beforeEach(async ({ page }) => {
        await loginForE2E(page);
    });

    test("defaults quick register to expense", async ({ page }) => {
        await expect(page.getByRole("button", { name: /gasto|expense/i }).first()).toHaveAttribute("aria-pressed", "true");
        await expect(page.getByRole("button", { name: /guardar gasto|save expense/i })).toBeVisible();
    });

    test("changes the save action and blue color when income is selected", async ({ page }) => {
        await page.getByRole("button", { name: /ingreso|income/i }).first().click();
        const save = page.getByRole("button", { name: /guardar ingreso|save income/i });
        await expect(save).toBeVisible();
        await expect(save).toHaveClass(/bg-info/);
    });

    test("posts quick income to the income endpoint", async ({ page }) => {
        await page.route("**/api/v1/incomes/quick", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data: {} }) }));
        await page.getByRole("button", { name: /ingreso|income/i }).first().click();
        await page.getByLabel(/monto|amount/i).fill("12.50");
        const request = page.waitForRequest((candidate) => candidate.url().includes("/api/v1/incomes/quick") && candidate.method() === "POST");
        await page.getByRole("button", { name: /guardar ingreso|save income/i }).click();
        await expect((await request).postDataJSON()).toEqual({ amount: 12.5 });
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
