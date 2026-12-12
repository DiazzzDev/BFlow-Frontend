const PENDING_CREDENTIALS_TTL_MS = 10 * 60 * 1000;

type PendingCredentials = {
    email: string;
    password: string;
    expiresAt: number;
};

let pendingCredentials: PendingCredentials | null = null;
let cleanupTimer: ReturnType<typeof setTimeout> | undefined;

export const rememberRegistrationPassword = (email: string, password: string) => {
    if (cleanupTimer) {
        clearTimeout(cleanupTimer);
    }
    pendingCredentials = {
        email: email.trim().toLowerCase(),
        password,
        expiresAt: Date.now() + PENDING_CREDENTIALS_TTL_MS,
    };
    cleanupTimer = setTimeout(() => {
        pendingCredentials = null;
    }, PENDING_CREDENTIALS_TTL_MS);
};

export const consumeRegistrationPassword = (email: string): string | null => {
    const credentials = pendingCredentials;
    clearRegistrationPassword();

    if (
        !credentials
        || credentials.expiresAt < Date.now()
        || credentials.email !== email.trim().toLowerCase()
    ) {
        return null;
    }

    return credentials.password;
};

export const clearRegistrationPassword = () => {
    if (cleanupTimer) {
        clearTimeout(cleanupTimer);
    }
    cleanupTimer = undefined;
    pendingCredentials = null;
};
