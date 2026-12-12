import { expect, test } from "./fixtures";
import { hasCredentials } from "./authenticated";
import { makeUniqueE2EData } from "./testData";

test.skip(!hasCredentials, "Requires the dedicated Cognito E2E user.");
test.setTimeout(90_000);

test("creates, edits, reloads, and removes only its own empty test wallet", async ({ page }) => {
	const data = makeUniqueE2EData();
	const {walletName} = data;
	const updatedName = `${walletName} edited`;
	const updatedDescription = `${data.transactionDescription} test record`;
	let createdWalletId: string | null = null;
	let walletDeleted = false;

	try {
		await page.goto("/app/wallets");
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
		const capacity = await page.evaluate(() => {
			const persisted = localStorage.getItem("bflow-auth-storage");
			const user = persisted
				? (JSON.parse(persisted) as { state?: { user?: { wallets?: unknown[]; plan?: { limits?: { WALLETS?: number } } | null } } }).state?.user
				: undefined;
			return {
				walletCount: user?.wallets?.length ?? 0,
				walletLimit: user?.plan?.limits?.WALLETS,
			};
		});
		if (capacity.walletLimit === undefined || capacity.walletCount >= capacity.walletLimit) {
			test.skip(true, `The test account has ${capacity.walletCount}/${capacity.walletLimit ?? "unknown"} wallet slots; create/update/delete needs an unused slot.`);
		}
		await expect(page.getByText(walletName, { exact: true })).toHaveCount(0);

		await page.getByRole("button", { name: /^(crear billetera|create wallet)$/i }).click();
		await page.getByLabel(/nombre|name/i).fill(walletName);
		await page.getByLabel(/descripción.*opcional|description.*optional/i).fill(data.transactionDescription);
		await page.getByLabel(/balance inicial|saldo inicial|initial balance/i).fill("0");

		const createResponsePromise = page.waitForResponse((response) =>
			new URL(response.url()).pathname.endsWith("/api/v1/wallets")
			&& response.request().method() === "POST",
		);
		const createModal = page.locator("div.fixed.inset-0.z-50").filter({
			has: page.getByRole("heading", { name: /nueva billetera|new wallet/i }),
		});
		await createModal.getByRole("button", { name: /^(crear billetera|create wallet)$/i }).click();
		const createResponse = await createResponsePromise;
		expect(createResponse.status()).toBeGreaterThanOrEqual(200);
		expect(createResponse.status()).toBeLessThan(300);
		const createdPayload = await createResponse.json().catch(() => null) as { id?: unknown; data?: { id?: unknown } } | null;
		const responseWalletId = createdPayload?.data?.id ?? createdPayload?.id;
		if (typeof responseWalletId === "string") { createdWalletId = responseWalletId; }

		const walletLink = page.locator('a[href^="/app/wallets/"]').filter({ hasText: walletName });
		await expect(walletLink).toBeVisible({ timeout: 15_000 });
		const walletPath = await walletLink.getAttribute("href");
		expect(walletPath).toMatch(/^\/app\/wallets\/[^/?#]+$/);
		createdWalletId ??= walletPath?.split("/").pop() ?? null;
		expect(createdWalletId).toBeTruthy();

		await walletLink.click();
		await expect(page.getByRole("heading", { level: 1, name: walletName })).toBeVisible();
		await expect(page.getByText("$0.00").first()).toBeVisible();
		await page.getByRole("button", { name: /ajustes|settings/i }).click();
		await expect(page).toHaveURL(/tab=settings/);

		const nameField = page.getByRole("textbox", { name: /^nombre$|^name$/i });
		const descriptionField = page.getByRole("textbox", { name: /descripción|description/i });
		await expect(nameField).toHaveValue(walletName);
		await nameField.fill(updatedName);
		await descriptionField.fill(updatedDescription);
		const updateResponsePromise = page.waitForResponse((response) =>
			new URL(response.url()).pathname.endsWith(`/api/v1/wallets/${createdWalletId}`)
			&& response.request().method() === "PATCH",
		);
		await page.getByRole("button", { name: /guardar cambios|save changes/i }).click();
		const updateResponse = await updateResponsePromise;
		expect(updateResponse.status()).toBeGreaterThanOrEqual(200);
		expect(updateResponse.status()).toBeLessThan(300);

		await page.reload();
		await expect(page.getByRole("heading", { level: 1, name: updatedName })).toBeVisible();
		await expect(page.getByRole("textbox", { name: /^nombre$|^name$/i })).toHaveValue(updatedName);
		await expect(page.getByRole("textbox", { name: /descripción|description/i })).toHaveValue(updatedDescription);

		await page.getByRole("button", { name: /eliminar billetera|delete wallet/i }).click();
		await expect(page.getByText(updatedName, { exact: false })).toBeVisible();
		const deleteResponsePromise = page.waitForResponse((response) =>
			new URL(response.url()).pathname.endsWith(`/api/v1/wallets/${createdWalletId}`)
			&& response.request().method() === "DELETE",
		);
		await page.getByRole("button", { name: /^(eliminar|delete)$/i }).click();
		const deleteResponse = await deleteResponsePromise;
		expect(deleteResponse.status()).toBeGreaterThanOrEqual(200);
		expect(deleteResponse.status()).toBeLessThan(300);
		walletDeleted = true;

		await expect(page).toHaveURL(/\/app\/wallets(?:[?#]|$)/);
		await expect(page.locator('a[href^="/app/wallets/"]').filter({ hasText: updatedName })).toHaveCount(0);
		await page.reload();
		await expect(page.locator('a[href^="/app/wallets/"]').filter({ hasText: updatedName })).toHaveCount(0);
	} finally {
		if (createdWalletId && !walletDeleted) {
			const apiBaseUrl = (process.env.VITE_API_URL ?? "").replace(/\/$/, "");
			const cleanupStatus = await page.evaluate(async ({ apiBaseUrl: cleanupApiBaseUrl, walletId }) => {
				const restored = await fetch('/api/v1/auth/session/restore', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' });
				const accessToken = restored.ok ? (await restored.json() as { accessToken?: string }).accessToken : undefined;
				if (!cleanupApiBaseUrl || !accessToken) { return null; }
				const response = await fetch(`${cleanupApiBaseUrl}/api/v1/wallets/${encodeURIComponent(walletId)}`, {
					method: "DELETE",
					headers: { Authorization: `Bearer ${accessToken}` },
				});
				return response.status;
			}, { apiBaseUrl, walletId: createdWalletId }).catch(() => null);
			if (cleanupStatus !== 404 && (cleanupStatus === null || cleanupStatus < 200 || cleanupStatus >= 300)) {
				expect(cleanupStatus, `cleanup status for wallet ${createdWalletId}`).toBe(404);
			}
		}
	}
});

test("wallet creation requires a name and exposes an accessible error without writing", async ({ page }) => {
	await page.goto("/app/wallets");
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	let createRequests = 0;
	page.on("request", (request) => {
		if (request.url().includes("/api/v1/wallets") && request.method() === "POST") { createRequests += 1; }
	});

	await page.getByRole("button", { name: /^(crear billetera|create wallet)$/i }).click();
	const createModal = page.locator("div.fixed.inset-0.z-50").filter({
		has: page.getByRole("heading", { name: /nueva billetera|new wallet/i }),
	});
	await createModal.getByRole("button", { name: /^(crear billetera|create wallet)$/i }).click();
	await expect(page.getByText(/nombre.*obligatorio|name is required/i)).toBeVisible();
	expect(createRequests).toBe(0);
});
