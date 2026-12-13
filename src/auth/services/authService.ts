import { cognitoRequest } from "@/auth/cognito/client";
import { beginAuthorization, beginHostedPage, beginLogout, establishServerSession, getCognitoTokens, getIdTokenClaims, isFederatedIdentity as isFederatedCognitoUser, revokeServerSession, type CognitoTokens } from "@/auth/cognito/oidc";
import { assertEmailActionAllowed } from "@/auth/utils/emailActionRateLimit";
import { markPendingLoginMethod } from "@/auth/utils/lastUsedLoginMethod";
import { config } from "@/config/config";
import { apiRequest } from "@/utils/api";

type AuthSession = {
    tokens?: {
        accessToken: { toString: () => string };
        idToken: { toString: () => string; payload: Record<string, unknown> };
    };
};
const clientId = config.COGNITO_CLIENT_ID;
type CognitoAuthenticationResult = {
    AccessToken?: string;
    IdToken?: string;
    RefreshToken?: string;
};
type CognitoSignInResponse = {
    AuthenticationResult?: CognitoAuthenticationResult;
    ChallengeName?: string;
    Session?: string;
};
export type CognitoSignInOutcome =
    | { kind: "authenticated"; tokens: Pick<CognitoTokens, "accessToken" | "idToken"> }
    | { kind: "challenge"; challengeName: string; session: string };

const getSignInOutcome = async (response: CognitoSignInResponse): Promise<CognitoSignInOutcome> => {
    const authentication = response.AuthenticationResult;
    if (authentication?.AccessToken && authentication.IdToken) {
        const tokens = {
            accessToken: authentication.AccessToken,
            idToken: authentication.IdToken,
            ...(authentication.RefreshToken ? { refreshToken: authentication.RefreshToken } : {}),
        };
        const sessionTokens = await establishServerSession(tokens);
        return { kind: "authenticated", tokens: { accessToken: sessionTokens.accessToken, idToken: sessionTokens.idToken } };
    }

    if (response.ChallengeName && response.Session) {
        return {
            kind: "challenge",
            challengeName: response.ChallengeName,
            session: response.Session,
        };
    }

    throw new Error("Cognito returned neither an authentication result nor a challenge.");
};
const getStringClaim = (claims: Record<string, unknown> | null, name: string) => {
    const claim = claims?.[name];
    return typeof claim === "string" ? claim : "";
};
export const authService = {
    async logout(): Promise<void> {
        await revokeServerSession();
        beginLogout();
    },
    async getSession(): Promise<AuthSession> {
        const tokens = await getCognitoTokens();
        if (!tokens) {return { tokens: undefined };}
        return { tokens: { accessToken: { toString: () => tokens.accessToken }, idToken: { toString: () => tokens.idToken, payload: getIdTokenClaims() ?? {} } } };
    },
    async getCurrentUser() {
        const tokens = await getCognitoTokens(); if (!tokens) {throw new Error("No active Cognito session.");}
        const claims = getIdTokenClaims();
        const userId = getStringClaim(claims, "sub");
        return { username: getStringClaim(claims, "cognito:username") || userId, userId };
    },
    async canChangePassword() { return Boolean(await getCognitoTokens()) && !isFederatedCognitoUser(); },
    isFederatedUser() { return isFederatedCognitoUser(); },
    async forgotPassword(email: string) { const username = email.trim().toLowerCase(); assertEmailActionAllowed("password-reset", username); return cognitoRequest("ForgotPassword", { ClientId: clientId, Username: username }); },
    async confirmForgotPassword(email: string, code: string, password: string) { return cognitoRequest("ConfirmForgotPassword", { ClientId: clientId, Username: email.trim().toLowerCase(), ConfirmationCode: code.trim(), Password: password }); },
    async changePassword(currentPassword: string, newPassword: string) {
        const tokens = await getCognitoTokens(); if (!tokens) {throw new Error("No active Cognito session.");}
        if (isFederatedCognitoUser()) {throw new Error("Federated users must set a password through email verification.");}
        return cognitoRequest("ChangePassword", { AccessToken: tokens.accessToken, PreviousPassword: currentPassword, ProposedPassword: newPassword });
    },
    async setFederatedPassword(password: string) {
        await apiRequest(`${config.API_BASE_URL}/api/v1/auth/password`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
        }, "No se pudo crear la contraseña");
    },
    async register(email: string, password: string, fullName: string) {
        const username = email.trim().toLowerCase(); assertEmailActionAllowed("signup", username);
        return cognitoRequest<{ UserConfirmed?: boolean }>("SignUp", { ClientId: clientId, Username: username, Password: password, UserAttributes: [{ Name: "email", Value: username }, { Name: "name", Value: fullName.trim() }] });
    },
    async confirmRegister(email: string, code: string) { return cognitoRequest("ConfirmSignUp", { ClientId: clientId, Username: email.trim().toLowerCase(), ConfirmationCode: code.trim() }); },
    async resendCode(email: string) { const username = email.trim().toLowerCase(); assertEmailActionAllowed("verification-resend", username); return cognitoRequest("ResendConfirmationCode", { ClientId: clientId, Username: username }); },
    async loginWithGoogle() { markPendingLoginMethod("Google"); await beginAuthorization("Google"); },
    async loginWithEmail(email: string, password: string): Promise<CognitoSignInOutcome> {
        markPendingLoginMethod("email");
        const response = await cognitoRequest<CognitoSignInResponse>("InitiateAuth", {
            AuthFlow: "USER_AUTH",
            ClientId: clientId,
            AuthParameters: {
                USERNAME: email.trim().toLowerCase(),
                PREFERRED_CHALLENGE: "PASSWORD",
                PASSWORD: password,
            },
        });
        return getSignInOutcome(response);
    },
    async respondToLoginChallenge(
        email: string,
        challengeName: string,
        session: string,
        responseValue: string,
    ): Promise<CognitoSignInOutcome> {
        const responseKey: Record<string, string> = {
            SOFTWARE_TOKEN_MFA: "SOFTWARE_TOKEN_MFA_CODE",
            SMS_MFA: "SMS_MFA_CODE",
            EMAIL_OTP: "EMAIL_OTP_CODE",
            NEW_PASSWORD_REQUIRED: "NEW_PASSWORD",
        };
        const challengeResponseKey = responseKey[challengeName];
        if (!challengeResponseKey) {
            throw new Error(`Unsupported Cognito sign-in challenge: ${challengeName}`);
        }

        const response = await cognitoRequest<CognitoSignInResponse>("RespondToAuthChallenge", {
            ChallengeName: challengeName,
            ClientId: clientId,
            Session: session,
            ChallengeResponses: {
                USERNAME: email.trim().toLowerCase(),
                [challengeResponseKey]: responseValue,
            },
        });
        return getSignInOutcome(response);
    },
    openManagedLogin() { beginHostedPage("login"); },
};
