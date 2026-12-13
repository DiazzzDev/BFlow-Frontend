import { expect, test, checkResponsiveLayout } from "./fixtures";
import { hasCredentials } from "./authenticated";

type RouteCase = {
	name: string;
	path: string;
	guest?: boolean;
};

const guestRoutes: RouteCase[] = [
	{ name: "landing", path: "/", guest: true },
	{ name: "terms", path: "/terms", guest: true },
	{ name: "privacy", path: "/privacy", guest: true },
	{ name: "cookies", path: "/cookies", guest: true },
	{ name: "contact", path: "/contact", guest: true },
	{ name: "documentation hub", path: "/docs", guest: true },
	{ name: "login", path: "/auth/login", guest: true },
	{ name: "registration", path: "/auth/register", guest: true },
	{ name: "forgot password", path: "/auth/forgot-password", guest: true },
	{ name: "reset password", path: "/auth/reset-password?email=responsive-check@example.com", guest: true },
	{ name: "verify account", path: "/auth/verify-account?email=responsive-check@example.com", guest: true },
];

const authenticatedRoutes: RouteCase[] = [
	{ name: "dashboard", path: "/app/dashboard" },
	{ name: "wallets", path: "/app/wallets" },
	{ name: "history", path: "/app/history" },
	{ name: "budgets", path: "/app/budgets" },
	{ name: "settings", path: "/app/settings" },
];

for (const route of guestRoutes) {
	test(`responsive route: ${route.name} (${route.path})`, async ({ page }) => {
		if (route.guest) {
			await page.addInitScript(() => {
				try {
					localStorage.removeItem("bflow-auth-storage");
					localStorage.removeItem("bflow.oidc.tokens");
					sessionStorage.clear();
				} catch {
					// The script may first run on an opaque about:blank document.
				}
			});
		}

		await page.goto(route.path);
		await expect(page.locator("h1").first(), `Expected ${route.path} to finish rendering its page heading`).toBeVisible();

		const layout = await checkResponsiveLayout(page);
		expect(layout.horizontalOverflow, `${route.path}: document width ${layout.documentWidth}px exceeds viewport ${layout.viewportWidth}px`).toBe(false);
		expect(layout.clippedControls, `${route.path}: interactive controls outside the viewport`).toEqual([]);
	});
}

test.describe("authenticated responsive routes", () => {
	test.skip(!hasCredentials, "Requires the dedicated Cognito E2E user.");

	for (const route of authenticatedRoutes) {
		test(`responsive route: ${route.name} (${route.path})`, async ({ page }) => {
			await page.goto(route.path);
			await expect(page.locator("h1").first(), `Expected ${route.path} to finish rendering its page heading`).toBeVisible();

			const layout = await checkResponsiveLayout(page);
			expect(layout.horizontalOverflow, `${route.path}: document width ${layout.documentWidth}px exceeds viewport ${layout.viewportWidth}px`).toBe(false);
			expect(layout.clippedControls, `${route.path}: interactive controls outside the viewport`).toEqual([]);
		});
	}
});
