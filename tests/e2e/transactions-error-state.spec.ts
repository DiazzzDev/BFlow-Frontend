import { expect, test } from './fixtures'

test('verifies that the prior generated transaction is absent without reading unrelated records', async ({ page }) => {
	await page.goto('/app/wallets')
	const walletLink = page.locator('a[href^="/app/wallets/"]').first()
	await expect(walletLink).toBeVisible()
	const walletPath = await walletLink.getAttribute('href')
	expect(walletPath).toMatch(/^\/app\/wallets\/[^/]+$/)
	await walletLink.click()
	await expect(page).toHaveURL(/\/app\/wallets\/[^/?]+/)

	const verification = await page.evaluate(async ({ path, apiBase }) => {
		const walletId = path.split('/').pop()!
		const restored = await fetch('/api/v1/auth/session/restore', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
		const accessToken = restored.ok ? (await restored.json() as { accessToken?: string }).accessToken : undefined
		if (!accessToken) { return { status: 0, recordRemains: true, error: 'Missing app session' } }
		const response = await fetch(`${apiBase}/api/v1/wallets/${encodeURIComponent(walletId)}/transactions?query=${encodeURIComponent('E2E transaction mxki1vkm-2vyb48')}&page=0&size=10`, {
			headers: { Authorization: `Bearer ${accessToken}` },
		})
		const body = await response.json() as { data?: { content?: Array<{ title?: string }> }; message?: string }
		return {
			status: response.status,
			recordRemains: body.data?.content?.some((transaction) => transaction.title === 'E2E transaction mxki1vkm-2vyb48') ?? true,
			error: body.message,
		}
	}, { path: walletPath!, apiBase: process.env.VITE_API_URL?.replace(/\/$/, '') ?? '' })
	expect(verification.status, `exact-record cleanup verification response: ${verification.error ?? 'no API message'}`).toBe(200)
	expect(verification.recordRemains).toBe(false)
})

test('shows a retryable error instead of an empty-wallet state when loading transactions fails', async ({ page }) => {
	await page.addInitScript(() => {
		const browserWindow = window as Window & { __e2eFailedListRequests?: number }
		const nativeFetch = window.fetch.bind(window)
		browserWindow.__e2eFailedListRequests = 0
		window.fetch = async (input, init) => {
			const inputUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
			const url = new URL(inputUrl, window.location.href)
			if (url.pathname.match(/\/api\/v1\/wallets\/[^/]+\/transactions$/) && (!init?.method || init.method === 'GET')) {
				browserWindow.__e2eFailedListRequests = (browserWindow.__e2eFailedListRequests ?? 0) + 1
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
	await expect(page.getByText(/sin transacciones|no transactions/i)).toHaveCount(0)
	await expect(errorAlert.getByRole('button', { name: /reintentar|retry/i })).toBeVisible()

	await errorAlert.getByRole('button', { name: /reintentar|retry/i }).click()
	await expect.poll(() => page.evaluate(() => (window as Window & { __e2eFailedListRequests?: number }).__e2eFailedListRequests ?? 0)).toBeGreaterThan(1)
	await expect(errorAlert.getByText(/no se pudo cargar la información|couldn't load this information/i)).toBeVisible()
})
