import { auditPageUX, checkResponsiveLayout, expect, test } from './fixtures'
import { makeUniqueE2EData } from './testData'

const incomeApiResponse = (response: import('@playwright/test').Response, method: string) => {
	const url = new URL(response.url())
	return url.pathname.match(/\/api\/v1\/incomes(?:\/[^/]+)?$/) !== null
		&& response.request().method() === method
}

test('creates, edits, reloads, and deletes only its generated income', async ({ page }, testInfo) => {
	const generated = makeUniqueE2EData()
	const title = generated.transactionDescription
	const editedTitle = `${title} edited`
	let createdId: string | undefined
	let duplicateId: string | undefined
	let deleted = false
	let duplicateDeleted = false

	try {
		await page.goto('/app/wallets')
		const walletLink = page.locator('a[href^="/app/wallets/"]').first()
		await expect(walletLink).toBeVisible()
		await walletLink.click()
		await expect(page).toHaveURL(/\/app\/wallets\/[^/?]+/)

		await page.getByRole('button', { name: /nueva transacción|new transaction/i }).click()
		const modal = page.getByRole('dialog')
		await modal.getByRole('tab', { name: /ingreso|income/i }).click()
		await modal.locator('#income-title').fill(title)
		await modal.locator('#income-amount').fill('0.01')
		const todayInElSalvador = new Intl.DateTimeFormat('es-SV', {
			timeZone: 'America/El_Salvador', day: '2-digit', month: '2-digit', year: 'numeric',
		}).format(new Date())
		await expect(modal.locator('#income-date')).toHaveValue(todayInElSalvador)
		const createLayout = await checkResponsiveLayout(page)
		expect(createLayout.horizontalOverflow).toBe(false)
		expect(createLayout.clippedControls).toEqual([])
		expect(await auditPageUX(page), 'transaction create modal axe audit').toEqual([])

		const createResponsePromise = page.waitForResponse((response) => incomeApiResponse(response, 'POST'))
		await modal.getByRole('button', { name: /crear ingreso|create income/i }).click()
		const createResponse = await createResponsePromise
		expect(createResponse.status(), 'income create status').toBeGreaterThanOrEqual(200)
		expect(createResponse.status(), 'income create status').toBeLessThan(300)
		const created = await createResponse.json() as { data?: { id?: string } }
		createdId = created.data?.id
		expect(createdId, 'the API returns the ID needed for safe cleanup').toBeTruthy()

		const transactionRow = page.locator('article').filter({ hasText: title })
		await expect(transactionRow).toBeVisible()
		if (testInfo.project.name === 'Tablet') {
			const screenshot = await page.screenshot({ path: 'test-results/tablet-transaction-row.png' })
			await testInfo.attach('tablet-transaction-row.png', { body: screenshot, contentType: 'image/png' })
		}
		await transactionRow.getByRole('button', { name: title }).click()
		const editDialog = page.getByRole('dialog')
		await expect(editDialog.locator('#income-title')).toHaveValue(title)
		await editDialog.locator('#income-title').fill(editedTitle)
		await editDialog.locator('#income-amount').fill('0.02')
		const updateResponsePromise = page.waitForResponse((response) => incomeApiResponse(response, 'PUT'))
		await editDialog.getByRole('button', { name: /guardar cambios|save changes/i }).click()
		const updateResponse = await updateResponsePromise
		expect(updateResponse.status(), 'income update status').toBeGreaterThanOrEqual(200)
		expect(updateResponse.status(), 'income update status').toBeLessThan(300)
		await expect(page.locator('article').filter({ hasText: editedTitle })).toBeVisible()

		await page.reload()
		await expect(page.locator('article').filter({ hasText: editedTitle })).toBeVisible()
		const updatedRow = page.locator('article').filter({ hasText: editedTitle })
		await updatedRow.getByRole('button', { name: /cambiar categoría|edit category/i }).click()
		const categoryMenu = page.getByRole('menu')
		await expect(categoryMenu).toBeVisible()
		const categoryOptions = categoryMenu.getByRole('menuitem')
		expect(await categoryOptions.count(), 'the wallet should expose at least one income category').toBeGreaterThan(1)
		const selectedCategory = (await categoryOptions.nth(1).innerText()).trim()
		const categoryMenuLayout = await checkResponsiveLayout(page)
		expect(categoryMenuLayout.horizontalOverflow).toBe(false)
		expect(categoryMenuLayout.clippedControls).toEqual([])
		expect(await auditPageUX(page, '[role="menu"]'), 'transaction category menu axe audit').toEqual([])
		const categoryUpdateResponsePromise = page.waitForResponse((response) => incomeApiResponse(response, 'PUT'))
		await categoryOptions.nth(1).click()
		const categoryUpdateResponse = await categoryUpdateResponsePromise
		expect(categoryUpdateResponse.status(), 'income category update status').toBeGreaterThanOrEqual(200)
		expect(categoryUpdateResponse.status(), 'income category update status').toBeLessThan(300)
		await expect(updatedRow.getByRole('button', { name: `Cambiar categoría: ${selectedCategory}` })).toBeVisible()
		await page.reload()
		await expect(page.locator('article').filter({ hasText: editedTitle }).getByRole('button', { name: `Cambiar categoría: ${selectedCategory}` })).toBeVisible()
		const categorizedRow = page.locator('article').filter({ hasText: editedTitle })
		await categorizedRow.getByRole('button', { name: /acciones de la transacción|transaction actions/i }).click()
		const duplicateResponsePromise = page.waitForResponse((response) => incomeApiResponse(response, 'POST'))
		await page.getByRole('menuitem', { name: /duplicar|duplicate/i }).click()
		const duplicateResponse = await duplicateResponsePromise
		expect(duplicateResponse.status(), 'income duplicate status').toBeGreaterThanOrEqual(200)
		expect(duplicateResponse.status(), 'income duplicate status').toBeLessThan(300)
		const duplicateRequest = duplicateResponse.request().postDataJSON() as { description?: string }
		expect(duplicateRequest.description, 'duplicate request marks the copied description').toContain('Transacción duplicada')
		const duplicate = await duplicateResponse.json() as { data?: { id?: string } }
		duplicateId = duplicate.data?.id
		expect(duplicateId, 'the API returns the duplicate ID needed for safe cleanup').toBeTruthy()
		await expect(page.locator('article').filter({ hasText: editedTitle })).toHaveCount(2)
		const duplicateCleanup = await page.evaluate(async ({ id, title: queryTitle, apiBase }) => {
			const restored = await fetch('/api/v1/auth/session/restore', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
			const accessToken = restored.ok ? (await restored.json() as { accessToken?: string }).accessToken : undefined
			if (!accessToken) { return { deleteStatus: 0, verifyStatus: 0, duplicateRemains: true, originalRemains: false } }
			const headers = { Authorization: `Bearer ${accessToken}` }
			const response = await fetch(`${apiBase}/api/v1/incomes/${encodeURIComponent(id)}`, { method: 'DELETE', headers })
			const verification = await fetch(`${apiBase}/api/v1/transactions?query=${encodeURIComponent(queryTitle)}&page=0&size=20`, { headers })
			const body = await verification.json() as { data?: { content?: Array<{ id?: string }> } }
			const records = body.data?.content ?? []
			return {
				deleteStatus: response.status,
				verifyStatus: verification.status,
				duplicateRemains: records.some((transaction) => transaction.id === id),
				originalRemains: records.some((transaction) => transaction.id !== id),
			}
		}, { id: duplicateId!, title: editedTitle, apiBase: process.env.VITE_API_URL?.replace(/\/$/, '') ?? '' })
		expect(duplicateCleanup.deleteStatus, 'duplicate exact-ID cleanup status').toBeGreaterThanOrEqual(200)
		expect(duplicateCleanup.deleteStatus, 'duplicate exact-ID cleanup status').toBeLessThan(300)
		expect(duplicateCleanup.verifyStatus, 'duplicate absence verification status').toBe(200)
		expect(duplicateCleanup.duplicateRemains, 'only the generated duplicate ID should be absent').toBe(false)
		expect(duplicateCleanup.originalRemains, 'the original generated income should remain').toBe(true)
		duplicateDeleted = true
		await page.reload()
		await expect(page.locator('article').filter({ hasText: editedTitle })).toHaveCount(1)
		const originalRow = page.locator('article').filter({ hasText: editedTitle })
		await originalRow.getByRole('button', { name: /acciones de la transacción|transaction actions/i }).click()
		await page.getByRole('menuitem', { name: /eliminar|delete/i }).click()
		const deleteDialog = page.getByRole('dialog')
		const deleteResponsePromise = page.waitForResponse((response) => incomeApiResponse(response, 'DELETE'))
		await deleteDialog.getByRole('button', { name: /^eliminar$|^delete$/i }).click()
		const deleteResponse = await deleteResponsePromise
		expect(deleteResponse.status(), 'income delete status').toBeGreaterThanOrEqual(200)
		expect(deleteResponse.status(), 'income delete status').toBeLessThan(300)
		deleted = true
		await expect(page.locator('article').filter({ hasText: editedTitle })).toHaveCount(0)
		await page.reload()
		await expect(page.locator('main h1')).toBeVisible()
		await expect(page.locator('article').filter({ hasText: editedTitle })).toHaveCount(0)
		const deletionCheck = await page.evaluate(async ({ id, title: queryTitle, apiBase }) => {
			const restored = await fetch('/api/v1/auth/session/restore', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
			const accessToken = restored.ok ? (await restored.json() as { accessToken?: string }).accessToken : undefined
			if (!accessToken) { return { status: 0, recordRemains: true } }
			const response = await fetch(`${apiBase}/api/v1/transactions?query=${encodeURIComponent(queryTitle)}&page=0&size=20`, {
				headers: { Authorization: `Bearer ${accessToken}` },
			})
			const body = await response.json() as { data?: { content?: Array<{ id?: string }> } }
			return {
				status: response.status,
				recordRemains: body.data?.content?.some((transaction) => transaction.id === id) ?? true,
			}
		}, { id: createdId!, title, apiBase: process.env.VITE_API_URL?.replace(/\/$/, '') ?? '' })
		expect(deletionCheck.status, 'transaction deletion verification status').toBe(200)
		expect(deletionCheck.recordRemains, 'only the generated transaction ID should be absent').toBe(false)
	} finally {
		if (duplicateId && !duplicateDeleted && !page.isClosed()) {
			const cleanupResult = await page.evaluate(async ({ id, title: queryTitle, apiBase }) => {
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
					stillExists: body.data?.content?.some((transaction) => transaction.id === id) ?? true,
				}
			}, { id: duplicateId, title: editedTitle, apiBase: process.env.VITE_API_URL?.replace(/\/$/, '') ?? '' })
			if (cleanupResult.deleteStatus < 200 || cleanupResult.deleteStatus >= 300 || cleanupResult.verifyStatus !== 200 || cleanupResult.stillExists) {
				expect(cleanupResult.deleteStatus, `duplicate cleanup DELETE status for ${duplicateId}`).toBeGreaterThanOrEqual(200)
				expect(cleanupResult.deleteStatus, `duplicate cleanup DELETE status for ${duplicateId}`).toBeLessThan(300)
				expect(cleanupResult.verifyStatus, `duplicate cleanup GET status for ${duplicateId}`).toBe(200)
				expect(cleanupResult.stillExists, `duplicate ${duplicateId} should be absent`).toBe(false)
			}
		}
		if (createdId && !deleted && !page.isClosed()) {
			const cleanupResult = await page.evaluate(async ({ id, title: queryTitle, apiBase }) => {
				const restored = await fetch('/api/v1/auth/session/restore', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' })
				const accessToken = restored.ok ? (await restored.json() as { accessToken?: string }).accessToken : undefined
				if (!accessToken) { return { deleteStatus: 0, verifyStatus: 0, stillExists: true } }
				const headers = { Authorization: `Bearer ${accessToken}` }
				const response = await fetch(`${apiBase}/api/v1/incomes/${encodeURIComponent(id)}`, {
					method: 'DELETE',
					headers,
				})
				const verification = await fetch(`${apiBase}/api/v1/transactions?query=${encodeURIComponent(queryTitle)}&page=0&size=20`, { headers })
				const body = await verification.json() as { data?: { content?: Array<{ id?: string }> } }
				return {
					deleteStatus: response.status,
					verifyStatus: verification.status,
					stillExists: body.data?.content?.some((transaction) => transaction.id === id) ?? true,
				}
			}, { id: createdId, title, apiBase: process.env.VITE_API_URL?.replace(/\/$/, '') ?? '' })
			if (cleanupResult.deleteStatus < 200 || cleanupResult.deleteStatus >= 300 || cleanupResult.verifyStatus !== 200 || cleanupResult.stillExists) {
				expect(cleanupResult.deleteStatus, `income cleanup DELETE status for ${createdId}`).toBeGreaterThanOrEqual(200)
				expect(cleanupResult.deleteStatus, `income cleanup DELETE status for ${createdId}`).toBeLessThan(300)
				expect(cleanupResult.verifyStatus, `income cleanup GET status for ${createdId}`).toBe(200)
				expect(cleanupResult.stillExists, `income ${createdId} should be absent`).toBe(false)
			}
		}
	}
})

test('rejects a zero income amount without sending a request', async ({ page }) => {
	const generated = makeUniqueE2EData()
	const mutationRequests: string[] = []
	page.on('request', (request) => {
		if (incomeApiResponseForRequest(request, 'POST')) { mutationRequests.push(request.url()) }
	})

	await page.goto('/app/wallets')
	const walletLink = page.locator('a[href^="/app/wallets/"]').first()
	await expect(walletLink).toBeVisible()
	await walletLink.click()
	await expect(page).toHaveURL(/\/app\/wallets\/[^/?]+/)
	await page.getByRole('button', { name: /nueva transacción|new transaction/i }).click()
	const modal = page.getByRole('dialog')
	await modal.getByRole('tab', { name: /ingreso|income/i }).click()
	await modal.locator('#income-title').fill(generated.transactionDescription)
	await modal.locator('#income-amount').fill('0')
	await modal.getByRole('button', { name: /crear ingreso|create income/i }).click()
	await expect(modal.getByText(/monto debe ser mayor a 0|amount must be greater than 0/i)).toBeVisible()
	expect(mutationRequests, 'invalid amount must not reach the API').toEqual([])
	const layout = await checkResponsiveLayout(page)
	expect(layout.horizontalOverflow).toBe(false)
	expect(layout.clippedControls).toEqual([])
	expect(await auditPageUX(page), 'invalid transaction modal axe audit').toEqual([])
})

const incomeApiResponseForRequest = (request: import('@playwright/test').Request, method: string) => {
	const url = new URL(request.url())
	return url.pathname.match(/\/api\/v1\/incomes(?:\/[^/]+)?$/) !== null
		&& request.method() === method
}
