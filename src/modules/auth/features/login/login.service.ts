import { resolveSession, syncAuthUser, getSessionTokens } from "@/auth/services/session.service";
import { authService } from "@/auth/services/authService";
import type { InternalUser } from "@/auth/InternalUser";

export { syncAuthUser } from "@/auth/services/session.service";

export const login = async (email: string) => {
    const tokens = await getSessionTokens();
    if (tokens) {
        return syncAuthUser(tokens.idToken, tokens.email);
    }
    await authService.loginWithEmail(email);
};

/**
 * If a Cognito session already exists, sync and return the user (no redirect).
 * Otherwise starts the corresponding Cognito Managed Login flow.
 */
export const loginWithGoogle = async (): Promise<InternalUser | void> => {
    const existingTokens = await getSessionTokens();

    if (existingTokens) {
        return syncAuthUser(existingTokens.idToken, existingTokens.email);
    }

    await authService.loginWithGoogle();
};

/** Re-export for flows that need to resolve an existing session. */
export { resolveSession };
