import AxeBuilder from '@axe-core/playwright'
import { expect, test as base } from '@playwright/test'

const apiBaseUrl = process.env.VITE_API_URL?.replace(/\/$/, '')

export const checkResponsiveLayout = async (page: import('@playwright/test').Page) => {
	return page.evaluate(() => {
		const viewportWidth = window.innerWidth
		const documentWidth = document.documentElement.scrollWidth
		const clippedControls: string[] = []
		const activeDialogs = document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal="true"]')
		const interactiveRoot = activeDialogs.length > 0 ? activeDialogs[activeDialogs.length - 1] : document
		const candidates = interactiveRoot.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [role="button"], [role="link"]')

		for (const element of candidates) {
			const style = window.getComputedStyle(element)
			if (style.display === 'none' || style.visibility === 'hidden' || element.getClientRects().length === 0 || element.closest('[aria-hidden="true"]')) {
				continue
			}
			const rect = element.getBoundingClientRect()
			if (rect.left < -1 || rect.right > viewportWidth + 1) {
				let scrollableAncestor = element.parentElement
				let isIntentionallyScrollable = false
				while (scrollableAncestor && scrollableAncestor !== document.documentElement) {
					const ancestorStyle = window.getComputedStyle(scrollableAncestor)
					const ancestorRect = scrollableAncestor.getBoundingClientRect()
					const canScrollHorizontally = /auto|scroll/.test(ancestorStyle.overflowX)
						&& scrollableAncestor.scrollWidth > scrollableAncestor.clientWidth
					const ancestorFitsViewport = ancestorRect.left >= -1 && ancestorRect.right <= viewportWidth + 1
					if (canScrollHorizontally && ancestorFitsViewport) {
						isIntentionallyScrollable = true
						break
					}
					scrollableAncestor = scrollableAncestor.parentElement
				}
				if (isIntentionallyScrollable) { continue }
				const label = element.getAttribute('aria-label') || element.innerText.trim() || element.tagName.toLowerCase()
				clippedControls.push(`${element.tagName.toLowerCase()} "${label.slice(0, 60)}" (${Math.round(rect.left)}..${Math.round(rect.right)}px)`)
			}
		}

		return {
			viewportWidth,
			documentWidth,
			horizontalOverflow: documentWidth > viewportWidth,
			clippedControls,
		}
	})
}

export const auditPageUX = async (page: import('@playwright/test').Page, scopeSelector?: string) => {
    const axe = new AxeBuilder({ page })
		.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    if (scopeSelector) { axe.include(scopeSelector) }
    const results = await axe.analyze()
	return results.violations.map((violation) => ({
		id: violation.id,
		impact: violation.impact,
		help: violation.help,
		nodes: violation.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
	}))
}

export const test = base.extend<{ browserDiagnostics: void }>({
	browserDiagnostics: [async ({ page }, use, testInfo) => {
		const pageErrors: string[] = []
		const consoleErrors: string[] = []
		const backendErrors: string[] = []

		page.on('pageerror', (error) => pageErrors.push(error.message))
		page.on('console', (message) => {
			if (message.type() === 'error') { consoleErrors.push(message.text()) }
		})
		page.on('response', (response) => {
			if (response.status() < 500) { return }
			try {
				const url = new URL(response.url())
				const apiOrigin = apiBaseUrl ? new URL(apiBaseUrl).origin : new URL(page.url()).origin
				if ((url.origin === apiOrigin || url.origin === new URL(page.url()).origin) && url.pathname.startsWith('/api/')) {
					backendErrors.push(`${response.status()} ${response.request().method()} ${url.pathname}`)
				}
			} catch {
				// Ignore non-URL configuration; only the configured Spring API is monitored.
			}
		})

		await use()

		if (testInfo.status === 'skipped') { return }
		if (page.isClosed() || page.url() === 'about:blank') { return }

		let responsiveResult: Awaited<ReturnType<typeof checkResponsiveLayout>> | null = null
		let accessibilityViolations: Awaited<ReturnType<typeof auditPageUX>> = []
		for (let attempt = 0; attempt < 2; attempt += 1) {
			try {
				if (attempt > 0) {
					await page.waitForLoadState('domcontentloaded', { timeout: 10_000 }).catch(() => {})
				}
				await page.waitForTimeout(250)
				responsiveResult = await checkResponsiveLayout(page)
				accessibilityViolations = await auditPageUX(page)
				if (accessibilityViolations.some((violation) => violation.id === 'page-has-heading-one')) {
					await page.waitForFunction(() => {
						const heading = document.querySelector<HTMLElement>('h1, [role="heading"][aria-level="1"]')
						if (!heading) { return false }
						const style = window.getComputedStyle(heading)
						return style.display !== 'none' && style.visibility !== 'hidden' && heading.getClientRects().length > 0
					}, undefined, { timeout: 3_000 }).catch(() => {})
					accessibilityViolations = await auditPageUX(page)
				}
				break
			} catch (error) {
				const message = (error as Error).message
				const navigationRace = /execution context was destroyed|most likely because of a navigation/i.test(message)
				if (navigationRace && attempt === 0 && !page.isClosed()) { continue; }
				pageErrors.push(`Could not complete automatic layout/accessibility audit: ${message}`)
				break
			}
		}

		const diagnostics = { pageErrors, consoleErrors, backendErrors, responsiveResult, accessibilityViolations }
		await testInfo.attach('zero-surprises-diagnostics.json', {
			body: JSON.stringify(diagnostics, null, 2),
			contentType: 'application/json',
		})

		expect(pageErrors, 'Uncaught page exceptions').toEqual([])
		expect(consoleErrors, 'Browser console errors').toEqual([])
		expect(backendErrors, 'Spring API responses with status >= 500').toEqual([])
		if (responsiveResult) {
			expect(responsiveResult.horizontalOverflow, `Document width ${responsiveResult.documentWidth}px exceeds viewport ${responsiveResult.viewportWidth}px`).toBe(false)
			expect(responsiveResult.clippedControls, 'Interactive controls clipped horizontally by the viewport').toEqual([])
		}
		if (testInfo.project.name !== 'setup') {
			expect(accessibilityViolations, 'axe accessibility violations (including contrast, input names, and touch target size)').toEqual([])
		}
	}, { auto: true }],
})

export { expect }
