import { auditPageUX, checkResponsiveLayout, expect, test } from './fixtures'

test('shows a retryable wallet-detail error instead of claiming it was not found', async ({ page }) => {
	await page.addInitScript(() => {
		const browserWindow = window as Window & { __e2eFailedWalletDetailRequests?: number }
		const nativeFetch = window.fetch.bind(window)
		browserWindow.__e2eFailedWalletDetailRequests = 0
		window.fetch = async (input, init) => {
			const inputUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
			const url = new URL(inputUrl, window.location.href)
			if (url.pathname.match(/^\/api\/v1\/wallets\/[^/]+$/) && (!init?.method || init.method === 'GET')) {
				browserWindow.__e2eFailedWalletDetailRequests = (browserWindow.__e2eFailedWalletDetailRequests ?? 0) + 1
				return new Response(JSON.stringify({ type: 'ForbiddenException', message: 'access control checks' }), {
					status: 403,
					headers: { 'Content-Type': 'application/json' },
				})
			}
			return nativeFetch(input, init)
		}
	})

	await page.goto('/app/wallets')
	const walletLink = page.locator('a[href^="/app/wallets/"]').first()
	await expect(walletLink).toBeVisible()
	await walletLink.click()
	await expect(page).toHaveURL(/\/app\/wallets\/[^/?]+/)

	const errorAlert = page.getByRole('alert')
	await expect(errorAlert.getByText(/no se pudo cargar la información|couldn't load this information/i)).toBeVisible()
	await expect(page.getByText(/billetera no encontrada|wallet not found/i)).toHaveCount(0)
	await expect(errorAlert.getByRole('button', { name: /reintentar|retry/i })).toBeVisible()
	const layout = await checkResponsiveLayout(page)
	expect(layout.horizontalOverflow).toBe(false)
	expect(layout.clippedControls).toEqual([])
	expect(await auditPageUX(page), 'wallet detail error-state axe audit').toEqual([])

	await errorAlert.getByRole('button', { name: /reintentar|retry/i }).click()
	await expect.poll(() => page.evaluate(() => (window as Window & { __e2eFailedWalletDetailRequests?: number }).__e2eFailedWalletDetailRequests ?? 0)).toBeGreaterThan(2)
	await expect(errorAlert.getByText(/no se pudo cargar la información|couldn't load this information/i)).toBeVisible()
})
