import { expect, test } from "./fixtures";

import { hasCredentials } from "./authenticated";

test.describe("wallets", () => {
	test.skip(!hasCredentials, "Set TEST_USER_EMAIL, TEST_USER_PASSWORD, VITE_COGNITO_CLIENT_ID, and VITE_COGNITO_REGION to run authenticated E2E tests.");

    test.beforeEach(async ({ page }) => {
        await page.goto("/app/wallets");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    test("lists, searches, and switches wallet scopes", async ({ page }) => {
        await expect(page.getByPlaceholder(/search wallet|buscar (cartera|billetera)/i)).toBeVisible();
        await page.getByPlaceholder(/search wallet|buscar (cartera|billetera)/i).fill("test");
        await expect(page).toHaveURL(/query=test/);

        await page.getByRole("tab", { name: /shared wallets|compartidas/i }).click();
        await expect(page).toHaveURL(/walletType=SHARED/);
        await expect(page.getByRole("button", { name: /create wallet|crear (cartera|billetera)/i })).toBeVisible();
    });
});
