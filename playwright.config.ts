import 'dotenv/config'
import { defineConfig, devices } from '@playwright/test'
import path from 'node:path'

const authFile = path.join(process.cwd(), 'playwright/.auth/user.json')
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5173'
const hasAuthCredentials = Boolean(
	(process.env.TEST_USER_EMAIL ?? process.env.PLAYWRIGHT_E2E_EMAIL)
		&& (process.env.TEST_USER_PASSWORD ?? process.env.PLAYWRIGHT_E2E_PASSWORD)
		&& process.env.VITE_COGNITO_CLIENT_ID
		&& process.env.VITE_COGNITO_REGION,
)

export default defineConfig({
	testDir: './tests/e2e',
	fullyParallel: true,
	workers: 1,
	forbidOnly: Boolean(process.env.CI),
	retries: process.env.CI ? 2 : 0,
	reporter: 'list',
	use: {
		baseURL,
		timezoneId: 'America/El_Salvador',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
		video: 'retain-on-failure',
	},
	projects: [
		{
			name: 'setup',
			testMatch: /auth\.setup\.ts/,
		},
		{
			name: 'Desktop-Chrome',
			dependencies: ['setup'],
			testIgnore: /auth\.setup\.ts/,
			use: {
				...devices['Desktop Chrome'],
				viewport: { width: 1440, height: 900 },
				...(hasAuthCredentials ? { storageState: authFile } : {}),
			},
		},
		{
			name: 'Mobile-Safari',
			dependencies: ['setup'],
			testIgnore: /auth\.setup\.ts/,
			use: {
				...devices['iPhone 14'],
				...(hasAuthCredentials ? { storageState: authFile } : {}),
			},
		},
		{
			name: 'Tablet',
			dependencies: ['setup'],
			testIgnore: /auth\.setup\.ts/,
			use: {
				...devices['iPad Mini'],
				...(hasAuthCredentials ? { storageState: authFile } : {}),
			},
		},
	],
	webServer: {
		command: 'bun run dev -- --strictPort',
		env: { VITE_E2E: 'true' },
		url: `${baseURL}/robots.txt`,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
	},
})
