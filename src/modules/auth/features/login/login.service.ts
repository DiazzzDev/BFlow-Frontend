import { resolveSession, syncAuthUser, getSessionTokens } from "@/auth/services/session.service";
import { authService } from "@/auth/services/authService";
import type { InternalUser } from "@/auth/InternalUser";
import type { CognitoSignInOutcome } from "@/auth/services/authService";
import { clearStoredCognitoTokens } from "@/auth/cognito/oidc";

export { syncAuthUser } from "@/auth/services/session.service";

export type EmailLoginResult =
    | { status: "authenticated"; user: InternalUser }
    | { status: "challenge"; challengeName: string; session: string };

const finishEmailSignIn = async (
    outcome: CognitoSignInOutcome,
    email: string,
): Promise<EmailLoginResult> => {
    if (outcome.kind === "challenge") {
        return { status: "challenge", challengeName: outcome.challengeName, session: outcome.session };
    }

    try {
        const user = await syncAuthUser(outcome.tokens.idToken, email.trim().toLowerCase());
        return { status: "authenticated", user };
    } catch (error) {
        clearStoredCognitoTokens();
        throw error;
    }
};

export const login = async (email: string, password: string): Promise<EmailLoginResult> => {
    const tokens = await getSessionTokens();
    if (tokens) {
        return { status: "authenticated", user: await syncAuthUser(tokens.idToken, tokens.email) };
    }
    return finishEmailSignIn(await authService.loginWithEmail(email, password), email);
};

export const continueEmailLogin = async (
    email: string,
    challengeName: string,
    session: string,
    responseValue: string,
): Promise<EmailLoginResult> => finishEmailSignIn(
    await authService.respondToLoginChallenge(email, challengeName, session, responseValue),
    email,
);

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
