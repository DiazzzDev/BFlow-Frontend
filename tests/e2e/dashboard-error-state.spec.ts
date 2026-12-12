import { auditPageUX, checkResponsiveLayout, expect, test } from './fixtures'

const dashboardEndpoints = [
	'/api/v1/dashboard/balance',
	'/api/v1/dashboard/budgets-health',
	'/api/v1/dashboard/recent-activity',
] as const

test('shows retryable errors instead of zero/empty dashboard data', async ({ page }) => {
	await page.addInitScript((endpoints) => {
		const endpointSet = new Set<string>(endpoints)
		const nativeFetch = window.fetch.bind(window)
		const browserWindow = window as Window & { __e2eRetryClicks?: number; __e2eDashboardRequests?: Record<string, number> }
		browserWindow.__e2eRetryClicks = 0
		browserWindow.__e2eDashboardRequests = {}
		document.addEventListener('click', (event) => {
			const target = event.target instanceof Element ? event.target.closest('button') : null
			if (target?.textContent?.match(/reintentar|retry/i)) {
				browserWindow.__e2eRetryClicks = (browserWindow.__e2eRetryClicks ?? 0) + 1
			}
		}, true)
		window.fetch = async (input, init) => {
			const inputUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
			const url = new URL(inputUrl, window.location.href)
			if (endpointSet.has(url.pathname) && (!init?.method || init.method === 'GET')) {
				const counts = browserWindow.__e2eDashboardRequests ?? {}
				counts[url.pathname] = (counts[url.pathname] ?? 0) + 1
				browserWindow.__e2eDashboardRequests = counts
				return new Response(JSON.stringify({ type: 'ForbiddenException', message: 'access control checks' }), {
					status: 403,
					headers: { 'Content-Type': 'application/json' },
				})
			}
			return nativeFetch(input, init)
		}
	}, dashboardEndpoints)

	await page.goto('/app/dashboard')
	const errorAlerts = page.getByRole('alert')
	await expect(errorAlerts).toHaveCount(3)
	for (let index = 0; index < 3; index += 1) {
		const alert = errorAlerts.nth(index)
		await expect(alert.getByText(/no se pudo cargar la información|couldn't load this information/i)).toBeVisible()
		await expect(alert.getByRole('button', { name: /reintentar|retry/i })).toBeVisible()
	}
	await expect(page.getByText(/no history yet|no budgets yet/i)).toHaveCount(0)

	const layout = await checkResponsiveLayout(page)
	expect(layout.horizontalOverflow).toBe(false)
	expect(layout.clippedControls).toEqual([])
	expect(await auditPageUX(page), 'dashboard error-state axe audit').toEqual([])

	const retryPathsByAlert = [
		'/api/v1/dashboard/balance',
		'/api/v1/dashboard/recent-activity',
		'/api/v1/dashboard/budgets-health',
	]
	for (let index = 0; index < retryPathsByAlert.length; index += 1) {
		const path = retryPathsByAlert[index]
		const beforeRetry = await page.evaluate((targetPath) => (window as Window & { __e2eDashboardRequests?: Record<string, number> }).__e2eDashboardRequests?.[targetPath] ?? 0, path)
		const clickCount = await page.evaluate(() => (window as Window & { __e2eRetryClicks?: number }).__e2eRetryClicks ?? 0)
		await errorAlerts.nth(index).getByRole('button', { name: /reintentar|retry/i }).click()
		await expect.poll(() => page.evaluate(() => (window as Window & { __e2eRetryClicks?: number }).__e2eRetryClicks ?? 0)).toBe(clickCount + 1)
		await expect.poll(() => page.evaluate((targetPath) => (window as Window & { __e2eDashboardRequests?: Record<string, number> }).__e2eDashboardRequests?.[targetPath] ?? 0, path)).toBeGreaterThan(beforeRetry)
	}
})
