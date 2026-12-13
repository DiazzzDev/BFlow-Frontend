import { faker } from '@faker-js/faker'

const uniqueSuffix = () => `${Date.now().toString(36)}-${faker.string.alphanumeric(6).toLowerCase()}`

export const makeUniqueE2EData = () => {
	const suffix = uniqueSuffix()
	return {
		walletName: `E2E wallet ${suffix}`,
		categoryName: `E2E category ${suffix}`,
		transactionDescription: `E2E transaction ${suffix}`,
	}
}
