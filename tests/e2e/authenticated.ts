export const credentials = {
	email: process.env.TEST_USER_EMAIL ?? process.env.PLAYWRIGHT_E2E_EMAIL,
	password: process.env.TEST_USER_PASSWORD ?? process.env.PLAYWRIGHT_E2E_PASSWORD,
};

export const hasCredentials = Boolean(
	credentials.email
		&& credentials.password
		&& process.env.VITE_COGNITO_CLIENT_ID
		&& process.env.VITE_COGNITO_REGION,
);
