import { auditPageUX, checkResponsiveLayout, expect, test } from './fixtures'
import { makeUniqueE2EData } from './testData'

const historyResponse = (response: import('@playwright/test').Response) =>
	response.request().method() === 'GET'
		&& new URL(response.url()).pathname.endsWith('/api/v1/transactions')

test.describe('transaction history', () => {
	test('opens a generated history entry read-only and cleans up its exact ID', async ({ page }) => {
		const title = makeUniqueE2EData().transactionDescription
		let createdId: string | undefined
		let deleted = false
		try {
			await page.goto('/app/wallets')
			const walletLink = page.locator('a[href^="/app/wallets/"]').first()
			await expect(walletLink).toBeVisible()
			await walletLink.click()
			await expect(page).toHaveURL(/\/app\/wallets\/[^/?]+/)
			await page.getByRole('button', { name: /nueva transacción|new transaction/i }).click()
			const createDialog = page.getByRole('dialog')
			await createDialog.getByRole('tab', { name: /ingreso|income/i }).click()
			await createDialog.locator('#income-title').fill(title)
			await createDialog.locator('#income-amount').fill('0.01')
			const createResponsePromise = page.waitForResponse((response) =>
				historyResponse(response) === false
					&& response.request().method() === 'POST'
					&& new URL(response.url()).pathname.endsWith('/api/v1/incomes'),
			)
			await createDialog.getByRole('button', { name: /crear ingreso|create income/i }).click()
			const createResponse = await createResponsePromise
			expect(createResponse.status(), 'income create status').toBeGreaterThanOrEqual(200)
			expect(createResponse.status(), 'income create status').toBeLessThan(300)
			const created = await createResponse.json() as { data?: { id?: string } }
			createdId = created.data?.id
			expect(createdId, 'the API returns the generated ID for exact cleanup').toBeTruthy()

			const historySearch = page.waitForResponse((response) =>
				historyResponse(response) && new URL(response.url()).searchParams.get('query') === title,
			)
			await page.goto(`/app/history?query=${encodeURIComponent(title)}`)
			const historyResult = await historySearch
			expect(historyResult.status(), 'generated history query status').toBe(200)
			const transactionCard = page.locator('article').filter({ hasText: title }).first()
			await expect(transactionCard).toBeVisible()
			await transactionCard.getByRole('button').first().click()
			const dialog = page.getByRole('dialog')
			await expect(dialog).toBeVisible()
			const titleField = dialog.locator('#income-title')
			await expect(titleField).toHaveValue(title)
			await expect(titleField).toBeDisabled()
			const layout = await checkResponsiveLayout(page)
			expect(layout.horizontalOverflow).toBe(false)
			expect(layout.clippedControls).toEqual([])
			expect(await auditPageUX(page), 'transaction details modal axe audit').toEqual([])

			const cleanup = await page.evaluate(async ({ id, title: queryTitle, apiBase }) => {
				const restored = await fetch('/api/v1/auth/session/restore', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
				const accessToken = restored.ok ? (await restored.json() as { accessToken?: string }).accessToken : undefined
				if (!accessToken) { return { deleteStatus: 0, verifyStatus: 0, stillExists: true } }
				const headers = { Authorization: `Bearer ${accessToken}` }
				const response = await fetch(`${apiBase}/api/v1/incomes/${encodeURIComponent(id)}`, { method: 'DELETE', headers })
				const verification = await fetch(`${apiBase}/api/v1/transactions?query=${encodeURIComponent(queryTitle)}&page=0&size=20`, { headers })
				const body = await verification.json() as { data?: { content?: Array<{ id?: string }> } }
				return {
					deleteStatus: response.status,
					verifyStatus: verification.status,
					stillExists: body.data?.content?.some((item) => item.id === id) ?? true,
				}
			}, { id: createdId!, title, apiBase: process.env.VITE_API_URL?.replace(/\/$/, '') ?? '' })
			expect(cleanup.deleteStatus, 'generated detail exact-ID cleanup status').toBeGreaterThanOrEqual(200)
			expect(cleanup.deleteStatus, 'generated detail exact-ID cleanup status').toBeLessThan(300)
			expect(cleanup.verifyStatus, 'generated detail absence verification status').toBe(200)
			expect(cleanup.stillExists, 'generated detail record should be absent after cleanup').toBe(false)
			deleted = true
		} finally {
			if (createdId && !deleted && !page.isClosed()) {
				const cleanup = await page.evaluate(async ({ id, title: queryTitle, apiBase }) => {
					const restored = await fetch('/api/v1/auth/session/restore', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
					const accessToken = restored.ok ? (await restored.json() as { accessToken?: string }).accessToken : undefined
					if (!accessToken) { return { deleteStatus: 0, verifyStatus: 0, stillExists: true } }
					const headers = { Authorization: `Bearer ${accessToken}` }
					const response = await fetch(`${apiBase}/api/v1/incomes/${encodeURIComponent(id)}`, { method: 'DELETE', headers })
					const verification = await fetch(`${apiBase}/api/v1/transactions?query=${encodeURIComponent(queryTitle)}&page=0&size=20`, { headers })
					const body = await verification.json() as { data?: { content?: Array<{ id?: string }> } }
					return {
						deleteStatus: response.status,
						verifyStatus: verification.status,
						stillExists: body.data?.content?.some((item) => item.id === id) ?? true,
					}
				}, { id: createdId, title, apiBase: process.env.VITE_API_URL?.replace(/\/$/, '') ?? '' })
				expect(cleanup.deleteStatus, `cleanup DELETE status for ${createdId}`).toBeGreaterThanOrEqual(200)
				expect(cleanup.deleteStatus, `cleanup DELETE status for ${createdId}`).toBeLessThan(300)
				expect(cleanup.verifyStatus, `cleanup GET status for ${createdId}`).toBe(200)
				expect(cleanup.stillExists, `generated detail ${createdId} should be absent`).toBe(false)
			}
		}
	})

	test('loads persisted history and applies the income type filter', async ({ page }) => {
		const initialHistory = page.waitForResponse(historyResponse)
		await page.goto('/app/history')

		const response = await initialHistory
		expect(response.status(), 'history API status').toBe(200)
		const payload = await response.json() as {
			data?: { content?: Array<{ title?: string }>; totalElements?: number; totalPages?: number }
		}
		expect(payload.data?.content, 'history API returns a transaction page').toBeTruthy()
		expect(Array.isArray(payload.data?.content)).toBe(true)
		expect(typeof payload.data?.totalElements).toBe('number')
		expect(typeof payload.data?.totalPages).toBe('number')

		if ((payload.data?.content?.length ?? 0) > 0) {
			const {title} = payload.data!.content![0]
			if (title) { await expect(page.getByRole('button', { name: new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first()).toBeVisible() }
		} else {
			await expect(page.getByText(/sin transacciones|no hay transacciones|no transactions/i)).toBeVisible()
		}

		const incomeHistory = page.waitForResponse((candidate) => {
			if (!historyResponse(candidate)) { return false }
			return new URL(candidate.url()).searchParams.get('type') === 'INCOME'
		})
		await page.getByRole('tab', { name: /ingresos|income/i }).click()
		const filteredResponse = await incomeHistory
		expect(filteredResponse.status(), 'income history API status').toBe(200)
		const filteredPayload = await filteredResponse.json() as {
			data?: { content?: Array<{ type?: string }> }
		}
		expect(filteredPayload.data?.content).toBeTruthy()
		expect(filteredPayload.data?.content?.every((transaction) => transaction.type === 'INCOME')).toBe(true)
		await expect(page).toHaveURL(/type=INCOME/)
	})

	test('applies date, wallet, category, amount, and search filters through the API', async ({ page }) => {
		const mobileLayout = (page.viewportSize()?.width ?? 0) < 1024
		const filterPrefix = mobileLayout ? 'history-mobile' : 'history-desktop'
		const firstPage = page.waitForResponse(historyResponse)
		await page.goto('/app/history')
		expect((await firstPage).status()).toBe(200)
		if (mobileLayout) { await page.getByRole('button', { name: /filtros|filters/i }).click() }

		const monthRequest = page.waitForResponse((response) => {
			if (!historyResponse(response)) { return false }
			return new URL(response.url()).searchParams.has('dateFrom')
		})
		await page.locator(`#${filterPrefix}-date`).click()
		await page.getByRole('option', { name: /este mes|this month/i }).click()
		const monthResponse = await monthRequest
		expect(monthResponse.status(), 'this-month filter status').toBe(200)
		const monthParams = new URL(monthResponse.url()).searchParams
		expect(monthParams.get('dateFrom')).toMatch(/^\d{4}-\d{2}-01$/)
		expect(monthParams.get('dateTo')).toMatch(/^\d{4}-\d{2}-\d{2}$/)

		const walletSelect = page.locator(`#${filterPrefix}-wallet`)
		await walletSelect.click()
		const walletOptions = page.getByRole('option')
		if (await walletOptions.count() > 1) {
			const walletRequest = page.waitForResponse((response) => {
				if (!historyResponse(response)) { return false }
				return Boolean(new URL(response.url()).searchParams.get('filterWalletId'))
			})
			await walletOptions.nth(1).click()
			const walletResponse = await walletRequest
			expect(walletResponse.status(), 'wallet filter status').toBe(200)
		} else {
			await walletSelect.press('Escape')
		}

		const minimumInput = page.locator(`#${filterPrefix}-minimum`)
		const minimumRequest = page.waitForResponse((response) => {
			if (!historyResponse(response)) { return false }
			return new URL(response.url()).searchParams.get('minimumAmount') === '0.01'
		})
		await minimumInput.fill('0.01')
		const minimumResponse = await minimumRequest
		expect(minimumResponse.status(), 'minimum amount filter status').toBe(200)
		expect(new URL(minimumResponse.url()).searchParams.get('dateFrom')).toMatch(/^\d{4}-\d{2}-01$/)

		const maximumRequest = page.waitForResponse((response) => {
			if (!historyResponse(response)) { return false }
			return new URL(response.url()).searchParams.get('maximumAmount') === '999999'
		})
		await page.locator(`#${filterPrefix}-maximum`).fill('999999')
		expect((await maximumRequest).status(), 'maximum amount filter status').toBe(200)

		const filterRegion = mobileLayout ? page.locator('#history-mobile-filters') : page.locator('aside').first()
		const categoryButton = filterRegion.locator('button[aria-pressed="false"]').first()
		if (await categoryButton.count()) {
			const categoryRequest = page.waitForResponse((response) => {
				if (!historyResponse(response)) { return false }
				return new URL(response.url()).searchParams.has('categoryIds')
			})
			await categoryButton.click()
			const categoryResponse = await categoryRequest
			expect(categoryResponse.status(), 'category filter status').toBe(200)
		}

		const uniqueQuery = `E2E no match ${Date.now()}`
		const searchRequest = page.waitForResponse((response) => {
			if (!historyResponse(response)) { return false }
			return new URL(response.url()).searchParams.get('query') === uniqueQuery
		})
		await page.locator('#txtSearchHistory').fill(uniqueQuery)
		const searchResponse = await searchRequest
		expect(searchResponse.status(), 'unique history search status').toBe(200)
		const searchedPayload = await searchResponse.json() as { data?: { content?: unknown[]; totalElements?: number } }
		expect(searchedPayload.data?.content).toEqual([])
		expect(searchedPayload.data?.totalElements).toBe(0)
		await expect(page.getByText('Sin movimientos')).toBeVisible()
	})

	test('paginates history when the server returns multiple pages', async ({ page }) => {
		const firstPageRequest = page.waitForResponse(historyResponse)
		await page.goto('/app/history?limit=1')
		const firstPageResponse = await firstPageRequest
		expect(firstPageResponse.status()).toBe(200)
		const firstPayload = await firstPageResponse.json() as { data?: { totalPages?: number; pageable?: { pageNumber?: number } } }
		if ((firstPayload.data?.totalPages ?? 0) < 2) {
			test.skip(true, 'Current account has fewer than two transactions; next-page journey is unavailable.')
		}

		const nextPageRequest = page.waitForResponse((response) => {
			if (!historyResponse(response)) { return false }
			return new URL(response.url()).searchParams.get('page') === '1'
		})
		await page.getByRole('button', { name: /siguiente|next page/i }).click()
		const nextPageResponse = await nextPageRequest
		expect(nextPageResponse.status(), 'next page API status').toBe(200)
		const nextPayload = await nextPageResponse.json() as { data?: { pageable?: { pageNumber?: number }; content?: unknown[] } }
		expect(nextPayload.data?.pageable?.pageNumber).toBe(1)
		expect(new URL(page.url()).searchParams.get('page')).toBe('2')
	})
})
