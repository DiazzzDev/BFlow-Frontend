import 'dotenv/config'
import { InitiateAuthCommand, CognitoIdentityProviderClient } from '@aws-sdk/client-cognito-identity-provider'
import { expect, test as setup } from './fixtures'
import fs from 'node:fs/promises'
import path from 'node:path'

const email = process.env.TEST_USER_EMAIL ?? process.env.PLAYWRIGHT_E2E_EMAIL
const password = process.env.TEST_USER_PASSWORD ?? process.env.PLAYWRIGHT_E2E_PASSWORD
const clientId = process.env.VITE_COGNITO_CLIENT_ID
const region = process.env.VITE_COGNITO_REGION
const authFile = path.join(process.cwd(), 'playwright/.auth/user.json')

setup('authenticate test user through Cognito', async ({ page }) => {
	if (!email || !password || !clientId || !region) {
		setup.skip(true,
			'Set TEST_USER_EMAIL, TEST_USER_PASSWORD, VITE_COGNITO_CLIENT_ID, and VITE_COGNITO_REGION to enable authenticated E2E tests.')
		return
	}

	const cognito = new CognitoIdentityProviderClient({ region })
	const initiateAuth = (authFlow: 'USER_PASSWORD_AUTH' | 'USER_AUTH') => cognito.send(new InitiateAuthCommand({
		AuthFlow: authFlow,
		ClientId: clientId,
		AuthParameters: {
			USERNAME: email,
			PASSWORD: password,
			...(authFlow === 'USER_AUTH' ? { PREFERRED_CHALLENGE: 'PASSWORD' } : {}),
		},
	}))

	let result
	try {
		result = await initiateAuth('USER_PASSWORD_AUTH')
	} catch (error) {
		const cognitoError = error as { name?: string; message?: string }
		if (cognitoError.name !== 'InvalidParameterException' || !/USER_PASSWORD_AUTH flow not enabled/i.test(cognitoError.message ?? '')) {
			throw error
		}
		// The deployed app client only enables USER_AUTH; use the same password
		// challenge as the frontend's regular sign-in flow.
		result = await initiateAuth('USER_AUTH')
	}
	const authentication = result.AuthenticationResult
	if (!authentication?.AccessToken || !authentication.IdToken) {
		throw new Error(`Cognito did not return an authenticated session (challenge: ${result.ChallengeName ?? 'no token result'}). Check the test user's MFA/password-auth settings.`)
	}

	if (!authentication.RefreshToken) {
		throw new Error('Cognito did not return a refresh token; authenticated browser tests require a refreshable session.')
	}
	await page.goto('/')
	const sessionStatus = await page.evaluate(async (tokens) => {
		const response = await fetch('/api/v1/auth/session', {
		method: 'POST', credentials: 'include',
		headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.accessToken}` },
		body: JSON.stringify({ idToken: tokens.idToken, refreshToken: tokens.refreshToken }),
		})
		return response.status
	}, { accessToken: authentication.AccessToken, idToken: authentication.IdToken, refreshToken: authentication.RefreshToken })
	expect(sessionStatus).toBe(200)
	await page.goto('/app/dashboard')
	await expect(page).toHaveURL(/\/app\/dashboard(?:[/?#]|$)/, { timeout: 30_000 })
	await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 30_000 })
	await expect(page.getByText(/recent activity|actividad reciente/i)).toBeVisible({ timeout: 30_000 })
	await fs.mkdir(path.dirname(authFile), { recursive: true })
	await page.context().storageState({ path: authFile })
})
