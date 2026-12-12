import { auditPageUX, checkResponsiveLayout, expect, test } from './fixtures'

test('shows a retryable budget-list error instead of an empty-budget state', async ({ page }) => {
	await page.addInitScript(() => {
		const browserWindow = window as Window & { __e2eFailedBudgetRequests?: number }
		const nativeFetch = window.fetch.bind(window)
		browserWindow.__e2eFailedBudgetRequests = 0
		window.fetch = async (input, init) => {
			const inputUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
			const url = new URL(inputUrl, window.location.href)
			if (url.pathname === '/api/v1/budgets' && (!init?.method || init.method === 'GET')) {
				browserWindow.__e2eFailedBudgetRequests = (browserWindow.__e2eFailedBudgetRequests ?? 0) + 1
				return new Response(JSON.stringify({ type: 'ForbiddenException', message: 'access control checks' }), {
					status: 403,
					headers: { 'Content-Type': 'application/json' },
				})
			}
			return nativeFetch(input, init)
		}
	})

	await page.goto('/app/budgets')
	const errorAlert = page.getByRole('alert')
	await expect(errorAlert.getByText(/no se pudo cargar la información|couldn't load this information/i)).toBeVisible()
	await expect(page.getByText(/sin presupuestos|no budgets/i)).toHaveCount(0)
	await expect(errorAlert.getByRole('button', { name: /reintentar|retry/i })).toBeVisible()

	const layout = await checkResponsiveLayout(page)
	expect(layout.horizontalOverflow).toBe(false)
	expect(layout.clippedControls).toEqual([])
	expect(await auditPageUX(page), 'budget error-state axe audit').toEqual([])

	await errorAlert.getByRole('button', { name: /reintentar|retry/i }).click()
	await expect.poll(() => page.evaluate(() => (window as Window & { __e2eFailedBudgetRequests?: number }).__e2eFailedBudgetRequests ?? 0)).toBeGreaterThan(2)
	await expect(errorAlert.getByText(/no se pudo cargar la información|couldn't load this information/i)).toBeVisible()
})
