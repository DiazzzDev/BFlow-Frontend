import { expect, test } from "./fixtures";
import { credentials, hasCredentials } from "./authenticated";

test.use({ storageState: { cookies: [], origins: [] } });

test("email login persists a real session and logout clears it", async ({ page }) => {
	test.skip(!hasCredentials, "Requires the dedicated Cognito E2E user.");
	if (!credentials.email || !credentials.password) { return; }

	await page.goto("/auth/login");
	await page.getByRole("textbox", { name: /correo|email/i }).fill(credentials.email);
	await page.getByRole("button", { name: /^(continuar|continue)$/i }).click();
	await page.getByLabel(/contraseña|password/i).fill(credentials.password);
	await page.getByRole("button", { name: /^(iniciar sesión|sign in)$/i }).click();

	await expect(page).toHaveURL(/\/app\/dashboard(?:[/?#]|$)/, { timeout: 30_000 });
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 30_000 });
	const tokenState = await page.evaluate(() => {
		const serialized = localStorage.getItem("bflow.oidc.tokens");
		return serialized ? JSON.parse(serialized) as { accessToken?: string; idToken?: string } : null;
	});
	expect(tokenState?.accessToken).toBeTruthy();
	expect(tokenState?.idToken).toBeTruthy();

	await page.reload();
	await expect(page).toHaveURL(/\/app\/dashboard(?:[/?#]|$)/, { timeout: 30_000 });
	await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 30_000 });
	await page.getByRole("button", { name: /abrir menú de la cuenta|open account menu/i }).click();
	await expect(page.getByText(credentials.email, { exact: true })).toBeVisible();
	await page.getByRole("button", { name: /cerrar sesión|sign out/i }).click();

	await expect(page).toHaveURL(/\/auth\/login(?:[/?#]|$)/, { timeout: 30_000 });
	await expect(page.getByRole("heading", { name: /bienvenido de nuevo|welcome back/i })).toBeVisible();
	const clearedTokenState = await page.evaluate(() => localStorage.getItem("bflow.oidc.tokens"));
	expect(clearedTokenState).toBeNull();
	await page.waitForLoadState("networkidle");
});

test("login rejects an invalid email before contacting Cognito", async ({ page }) => {
	await page.goto("/auth/login");
	let cognitoRequests = 0;
	page.on("request", (request) => {
		if (request.url().includes("cognito-idp.")) { cognitoRequests += 1; }
	});

	const emailField = page.getByRole("textbox", { name: /correo|email/i });
	await emailField.fill("invalid-email");
	await page.getByRole("button", { name: /^(continuar|continue)$/i }).click();

	await expect(emailField).toBeFocused();
	await expect(page.getByText(/correo electrónico válido|valid email|invalid email/i)).toBeVisible();
	expect(cognitoRequests).toBe(0);
});

test("registration rejects invalid email before creating an account", async ({ page }) => {
	await page.goto("/auth/register");
	let cognitoRequests = 0;
	page.on("request", (request) => {
		if (request.url().includes("cognito-idp.")) { cognitoRequests += 1; }
	});

	await page.getByRole("textbox", { name: /nombre completo|full name/i }).fill("E2E Validation");
	await page.getByRole("textbox", { name: /correo|email/i }).fill("invalid-email");
	await page.getByRole("textbox", { name: /contraseña|password/i }).fill("SecureTest123!");
	await page.getByRole("button", { name: /crear cuenta|create account|registrarme/i }).click();

	await expect(page.getByText(/correo electrónico válido|valid email address|invalid email/i)).toBeVisible();
	expect(cognitoRequests).toBe(0);
});

test("password recovery rejects invalid email without sending a reset request", async ({ page }) => {
	await page.goto("/auth/forgot-password");
	let cognitoRequests = 0;
	page.on("request", (request) => {
		if (request.url().includes("cognito-idp.")) { cognitoRequests += 1; }
	});

	const emailField = page.getByRole("textbox", { name: /correo|email/i });
	await emailField.fill("invalid-email");
	await page.getByRole("button", { name: /enviar código|send code|continue/i }).click();

	await expect(page.getByText(/correo electrónico válido|valid email address|invalid email/i)).toBeVisible();
	expect(cognitoRequests).toBe(0);
});

