import { expect, test, auditPageUX, checkResponsiveLayout } from './fixtures'

const budgetResponse = (response: import('@playwright/test').Response, method: string, id?: string) => {
	const url = new URL(response.url())
	return url.pathname.match(/\/api\/v1\/budgets(?:\/[^/]+(?:\/detail)?)?$/) !== null
		&& response.request().method() === method
		&& (!id || url.pathname.endsWith(`/api/v1/budgets/${id}`)
			|| (method === 'GET' && url.pathname.endsWith(`/api/v1/budgets/${id}/detail`)))
}

const expectAuditableLayout = async (page: import('@playwright/test').Page, surface: string) => {
	const layout = await checkResponsiveLayout(page)
	expect(layout.horizontalOverflow, `${surface}: horizontal overflow`).toBe(false)
	expect(layout.clippedControls, `${surface}: clipped controls`).toEqual([])
	expect(await auditPageUX(page), `${surface}: axe audit`).toEqual([])
}

test('creates, updates, reloads, and deletes only its generated budget', async ({ page }) => {
	test.setTimeout(90_000)
	let budgetId: string | undefined
	let deleted = false

	try {
		const listRequest = page.waitForResponse((response) => budgetResponse(response, 'GET'))
		await page.goto('/app/budgets')
		const initialListResponse = await listRequest
		expect(initialListResponse.status(), 'initial budgets request').toBe(200)
		const initialList = await initialListResponse.json() as {
			data?: { content?: Array<{ id: string }>; totalElements?: number }
		}
		if ((initialList.data?.totalElements ?? initialList.data?.content?.length ?? 0) > 0) {
			test.skip(true, 'The test account already has budgets; do not mutate existing records.')
		}
		await expect(page.getByText(/sin presupuestos|no budgets/i)).toBeVisible()

		await page.getByRole('button', { name: /^(crear presupuesto|create budget)$/i }).click()
		const createDialog = page.getByRole('dialog')
		await expect(createDialog).toBeVisible()
		const scopeCategoryTab = createDialog.getByRole('tab', { name: /^(categoría|category)$/i })
		await scopeCategoryTab.click()
		const categorySelect = createDialog.locator('#budgetCategoryId')
		await expect(categorySelect).toBeEnabled()
		await categorySelect.click()
		const categoryOptions = page.getByRole('option')
		if (await categoryOptions.count() < 2) {
			test.skip(true, 'No expense category is available for a generated budget.')
		}
		await categoryOptions.nth(1).click()
		const categoryName = (await categorySelect.innerText()).trim()
		const amountInput = createDialog.locator('#amount')
		const submitButton = createDialog.getByRole('button', { name: /^(crear presupuesto|create budget)$/i })
		const mutationRequests: string[] = []
		page.on('request', (request) => {
			const url = new URL(request.url())
			if (url.pathname === '/api/v1/budgets' && request.method() === 'POST') {
				mutationRequests.push(request.url())
			}
		})

		await expectAuditableLayout(page, 'budget create form')

		await submitButton.click()
		await expect(createDialog.getByText(/el monto es obligatorio|amount is required/i)).toBeVisible()
		expect(mutationRequests, 'empty form must not send a create request').toEqual([])
		await amountInput.fill('0.50')
		await submitButton.click()
		await expect(createDialog.getByText(/al menos 1|at least 1/i)).toBeVisible()
		expect(mutationRequests, 'amount below API minimum must not send a create request').toEqual([])

		await amountInput.fill('1.00')
		const createResponsePromise = page.waitForResponse((response) => budgetResponse(response, 'POST'))
		await submitButton.click()
		const createResponse = await createResponsePromise
		expect(createResponse.status(), 'budget create status').toBeGreaterThanOrEqual(200)
		expect(createResponse.status(), 'budget create status').toBeLessThan(300)
		const created = await createResponse.json() as { data?: { id?: string }; id?: string }
		const createdBudgetId = created.data?.id ?? created.id
		expect(createdBudgetId, 'create response returns ID for exact cleanup').toBeTruthy()
		if (!createdBudgetId) { throw new Error('Create budget response did not include its ID; cannot safely continue.') }
		budgetId = createdBudgetId

		const detailRequest = page.waitForResponse((response) => budgetResponse(response, 'GET', budgetId))
		await page.goto(`/app/budgets/${budgetId}`)
		const detailResponse = await detailRequest
		expect(detailResponse.status(), 'created budget detail status').toBe(200)
		await expect(page.getByRole('heading', { name: categoryName })).toBeVisible()
		await expect(page.getByText('$1.00').first()).toBeVisible()
		await expectAuditableLayout(page, 'budget detail overview')

		await page.getByRole('tab', { name: /ajustes|settings/i }).click()
		await expectAuditableLayout(page, 'budget settings')
		const settingsAmount = page.locator('#budgetSettingsAmount')
		await expect(settingsAmount).toHaveValue('1')
		await settingsAmount.fill('1.02')
		const updateResponsePromise = page.waitForResponse((response) => budgetResponse(response, 'PATCH', budgetId))
		await page.getByRole('button', { name: /guardar|save/i }).click()
		const updateResponse = await updateResponsePromise
		expect(updateResponse.status(), 'budget update status').toBeGreaterThanOrEqual(200)
		expect(updateResponse.status(), 'budget update status').toBeLessThan(300)
		await page.reload()
		await page.getByRole('tab', { name: /ajustes|settings/i }).click()
		await expect(page.locator('#budgetSettingsAmount')).toHaveValue('1.02')
		await expectAuditableLayout(page, 'reloaded budget settings')

		await page.getByRole('button', { name: /^(eliminar|delete)$/i }).click()
		const deleteDialog = page.getByRole('dialog')
		await expect(deleteDialog.getByText(categoryName)).toBeVisible()
		await expect.poll(
			() => deleteDialog.evaluate((dialog) => Number(getComputedStyle(dialog).opacity)),
			{ message: 'delete confirmation entrance animation settles before contrast audit' },
		).toBe(1)
		await expectAuditableLayout(page, 'budget delete confirmation')
		const deleteResponsePromise = page.waitForResponse((response) => budgetResponse(response, 'DELETE', budgetId))
		await deleteDialog.getByRole('button', { name: /^(eliminar|delete)$/i }).click()
		const deleteResponse = await deleteResponsePromise
		expect(deleteResponse.status(), 'budget delete status').toBeGreaterThanOrEqual(200)
		expect(deleteResponse.status(), 'budget delete status').toBeLessThan(300)
		deleted = true

		await expect(page).toHaveURL(/\/app\/budgets(?:[?#]|$)/)
		await expect(page.getByText(/sin presupuestos|no budgets/i)).toBeVisible()
		const verifyRequest = page.waitForResponse((response) => budgetResponse(response, 'GET'))
		await page.reload()
		await expect(page.getByText(/sin presupuestos|no budgets/i)).toBeVisible()
		const verifyResponse = await verifyRequest
		expect(verifyResponse.status(), 'post-delete budgets reload').toBe(200)
		const verifyPayload = await verifyResponse.json() as { data?: { content?: Array<{ id: string }>; totalElements?: number } }
		expect(verifyPayload.data?.content?.some((budget) => budget.id === budgetId)).toBe(false)
	} finally {
		if (budgetId && !deleted && !page.isClosed()) {
			const cleanup = await page.evaluate(async ({ id, apiBase }) => {
				const restored = await fetch('/api/v1/auth/session/restore', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
				const accessToken = restored.ok ? (await restored.json() as { accessToken?: string }).accessToken : undefined
				if (!apiBase || !accessToken) { return { deleteStatus: 0, verifyStatus: 0, stillExists: true } }
				const headers = { Authorization: `Bearer ${accessToken}` }
				const listUrl = `${apiBase}/api/v1/budgets?page=0&size=100`
				const before = await fetch(listUrl, { headers })
				const beforePayload = await before.json() as { data?: { content?: Array<{ id: string }> } }
				let deleteStatus = 204
				if (beforePayload.data?.content?.some((budget) => budget.id === id)) {
					deleteStatus = (await fetch(`${apiBase}/api/v1/budgets/${encodeURIComponent(id)}`, { method: 'DELETE', headers })).status
				}
				const verification = await fetch(listUrl, { headers })
				const afterPayload = await verification.json() as { data?: { content?: Array<{ id: string }> } }
				return {
					deleteStatus,
					verifyStatus: verification.status,
					stillExists: afterPayload.data?.content?.some((budget) => budget.id === id) ?? true,
				}
			}, { id: budgetId, apiBase: process.env.VITE_API_URL?.replace(/\/$/, '') ?? '' })
			if (cleanup.deleteStatus < 200 || cleanup.deleteStatus >= 300 || cleanup.verifyStatus !== 200 || cleanup.stillExists) {
				expect(cleanup, `cleanup of generated budget ${budgetId}`).toEqual({
					deleteStatus: expect.any(Number),
					verifyStatus: 200,
					stillExists: false,
				})
			}
		}
	}
})

test('reports an API response parsing failure without an unhandled browser exception', async ({ page }) => {
	await page.goto('/app/budgets')
	await page.getByRole('button', { name: /^(crear presupuesto|create budget)$/i }).click()
	const dialog = page.getByRole('dialog')
	await dialog.getByRole('tab', { name: /^(categoría|category)$/i }).click()
	const categorySelect = dialog.locator('#budgetCategoryId')
	await expect(categorySelect).toBeEnabled()
	await categorySelect.click()
	const categoryOptions = page.getByRole('option')
	if (await categoryOptions.count() < 2) {
		test.skip(true, 'No expense category is available to reach the budget API error state.')
	}
	await categoryOptions.nth(1).click()
	await dialog.locator('#amount').fill('1.00')
	let interceptedPosts = 0
	await page.route('**/api/v1/budgets', async (route) => {
		if (route.request().method() !== 'POST') {
			await route.continue()
			return
		}
		interceptedPosts += 1
		await route.fulfill({
			status: 200,
			contentType: 'application/json',
			body: '{',
		})
	})

	const submit = dialog.getByRole('button', { name: /^(crear presupuesto|create budget)$/i })
	await submit.click()
	await expect(page.getByText(/error al crear el presupuesto|error creating the budget/i)).toBeVisible()
	await expect(dialog).toBeVisible()
	expect(interceptedPosts, 'one create attempt is intercepted without reaching the deployed API').toBe(1)
})
