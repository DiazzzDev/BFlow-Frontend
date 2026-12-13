import { config } from "@/config/config";

export type CognitoTokens = { accessToken: string; idToken: string; refreshToken?: string };
let activeTokens: CognitoTokens | null = null;
let sessionRestore: Promise<CognitoTokens | null> | null = null;

const keys = { state: "bflow.oidc.state", verifier: "bflow.oidc.verifier", transaction: "bflow.oidc.transaction", tokens: "bflow.oidc.tokens" };
const silentProbeKey = "bflow.oidc.sso-probe-at";
const silentProbeCooldownMs = 5 * 60 * 1000;
const TRANSACTION_TTL_MS = 10 * 60 * 1000;
const AUTH_CHANNEL = "bflow-auth-session";
const notifyOtherTabs = (event: "session-changed" | "signed-out") => {
    if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel(AUTH_CHANNEL);
        channel.postMessage(event);
        channel.close();
    }
};
const configurationError = "Cognito no está configurado para este entorno. Configura las variables VITE_COGNITO_* antes de iniciar sesión.";
const domain = () => {
    const value = config.COGNITO_DOMAIN.replace(/\/$/, "");
    if (!/^https:\/\/[^/]+$/i.test(value)) {throw new Error(configurationError);}
    return value;
};
const assertOAuthConfiguration = () => {
    if (!config.COGNITO_CLIENT_ID || !config.VITE_COGNITO_REDIRECT_SIGN_IN) {throw new Error(configurationError);}
    domain();
};
const authorizationScope = () => [
    "openid",
    "email",
    "profile",
    ...(config.COGNITO_SELF_SERVICE_MFA_ENABLED ? ["aws.cognito.signin.user.admin"] : []),
].join(" ");
const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const random = () => { const bytes = new Uint8Array(32); crypto.getRandomValues(bytes); return b64(bytes); };

type OAuthTransaction = { state: string; verifier: string; createdAt: number };
const sessionUrl = (action: "" | "/restore" | "/logout") =>
    `${config.API_BASE_URL}/api/v1/auth/session${action}`;

/** Move the refresh token to an HttpOnly cookie; only short-lived tokens stay in memory. */
export const establishServerSession = async (tokens: CognitoTokens): Promise<CognitoTokens> => {
    if (!tokens.refreshToken) {throw new Error("Cognito did not return a refresh token.");}
    const response = await fetch(sessionUrl(""), {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tokens.accessToken}` },
        body: JSON.stringify({ idToken: tokens.idToken, refreshToken: tokens.refreshToken }),
    });
    if (!response.ok) {throw new Error("No se pudo establecer la sesión segura.");}
    const payload = await response.json() as { accessToken?: string; idToken?: string };
    if (!payload.accessToken || !payload.idToken) {throw new Error("El servidor devolvió una sesión incompleta.");}
    const establishedTokens = { accessToken: payload.accessToken, idToken: payload.idToken };
    activeTokens = establishedTokens;
    notifyOtherTabs("session-changed");
    clearTransaction();
    sessionStorage.removeItem(silentProbeKey);
    return establishedTokens;
};
const saveTransaction = (transaction: OAuthTransaction) => {
    sessionStorage.setItem(keys.state, transaction.state);
    sessionStorage.setItem(keys.verifier, transaction.verifier);
    // Cognito normally returns in the same tab. This short-lived backup covers
    // browsers that restore the callback in a new tab without persisting sessionStorage.
    localStorage.setItem(keys.transaction, JSON.stringify(transaction));
};
const readTransaction = (): OAuthTransaction | null => {
    const state = sessionStorage.getItem(keys.state); const verifier = sessionStorage.getItem(keys.verifier);
    if (state && verifier) {return { state, verifier, createdAt: Date.now() };}
    try {
        const value = JSON.parse(localStorage.getItem(keys.transaction) ?? "") as OAuthTransaction;
        return value.state && value.verifier && Date.now() - value.createdAt <= TRANSACTION_TTL_MS ? value : null;
    } catch { return null; }
};
const clearTransaction = () => { sessionStorage.removeItem(keys.state); sessionStorage.removeItem(keys.verifier); localStorage.removeItem(keys.transaction); };

export const beginAuthorization = async (
    provider?: string,
    options: { loginHint?: string; silent?: boolean } = {},
) => {
    assertOAuthConfiguration();
    const state = random(); const verifier = random();
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    saveTransaction({ state, verifier, createdAt: Date.now() });
    const query = new URLSearchParams({ client_id: config.COGNITO_CLIENT_ID, response_type: "code", scope: authorizationScope(), redirect_uri: config.VITE_COGNITO_REDIRECT_SIGN_IN, state, code_challenge: b64(new Uint8Array(digest)), code_challenge_method: "S256" });
    if (provider) {query.set("identity_provider", provider);}
    if (options.loginHint) {query.set("login_hint", options.loginHint.trim().toLowerCase());}
    if (options.silent) {
        sessionStorage.setItem(silentProbeKey, Date.now().toString());
        query.set("prompt", "none");
    } else {
        sessionStorage.removeItem(silentProbeKey);
    }
    window.location.assign(`${domain()}/oauth2/authorize?${query.toString()}`);
};

export const shouldProbeManagedLoginSession = () => {
    const startedAt = Number(sessionStorage.getItem(silentProbeKey));
    if (!Number.isFinite(startedAt) || startedAt <= 0) {return true;}
    if (Date.now() - startedAt > silentProbeCooldownMs) {
        sessionStorage.removeItem(silentProbeKey);
        return true;
    }
    return false;
};

export const exchangeAuthorizationCode = async (): Promise<CognitoTokens> => {
    assertOAuthConfiguration();
    const query = new URLSearchParams(window.location.search); const code = query.get("code"); const state = query.get("state");
    const authorizationError = query.get("error");
    const authorizationErrorDescription = query.get("error_description");
    const transaction = readTransaction();
    if (authorizationError) {
        clearTransaction();
        throw new Error(authorizationErrorDescription ?? `Cognito authorization failed: ${authorizationError}`);
    }
    if (!code || !transaction || state !== transaction.state) {throw new Error("Invalid Cognito callback. Start the sign-in flow again from this browser tab.");}
    const response = await fetch(`${domain()}/oauth2/token`, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", client_id: config.COGNITO_CLIENT_ID, redirect_uri: config.VITE_COGNITO_REDIRECT_SIGN_IN, code, code_verifier: transaction.verifier }) });
    if (!response.ok) {throw new Error("Cognito token exchange failed.");}
    const payload = await response.json() as { access_token?: string; id_token?: string; refresh_token?: string };
    if (!payload.access_token || !payload.id_token) {throw new Error("Cognito returned incomplete tokens.");}
    const tokens = { accessToken: payload.access_token, idToken: payload.id_token, refreshToken: payload.refresh_token };
    return establishServerSession(tokens);
};

export const getStoredCognitoTokens = (): CognitoTokens | null => activeTokens;

export const clearStoredCognitoTokens = () => {
    activeTokens = null;
    sessionStorage.removeItem(keys.tokens);
    localStorage.removeItem(keys.tokens);
};

const decodeJwtPayload = (token: string): Record<string, unknown> | null => {
    try { const encoded = token.split(".")[1]; return encoded ? JSON.parse(atob(encoded.replace(/-/g, "+").replace(/_/g, "/"))) as Record<string, unknown> : null; } catch { return null; }
};
const isExpiring = (token: string) => { const exp = decodeJwtPayload(token)?.exp; return typeof exp !== "number" || exp * 1000 < Date.now() + 30_000; };

export const getCognitoTokens = async (): Promise<CognitoTokens | null> => {
    if (activeTokens && !isExpiring(activeTokens.accessToken)) {return activeTokens;}
    if (!sessionRestore) {
        const restore = async () => {
            // One-time migration from the previous browser-readable token store.
            const legacy = localStorage.getItem(keys.tokens) ?? sessionStorage.getItem(keys.tokens);
            if (legacy) {
                try {
                    const parsed = JSON.parse(legacy) as CognitoTokens;
                    if (parsed.accessToken && parsed.idToken && parsed.refreshToken) {
                        await establishServerSession(parsed);
                        return activeTokens;
                    }
                } catch {
                    // Fall through to restoring the HttpOnly cookie session.
                } finally {
                    localStorage.removeItem(keys.tokens);
                    sessionStorage.removeItem(keys.tokens);
                }
            }
            const response = await fetch(sessionUrl("/restore"), {
                method: "POST", credentials: "include",
                headers: { "Content-Type": "application/json" }, body: "{}",
            });
            if (!response.ok) {clearStoredCognitoTokens(); return null;}
            const payload = await response.json() as { accessToken?: string; idToken?: string };
            if (!payload.accessToken || !payload.idToken) {clearStoredCognitoTokens(); return null;}
            activeTokens = { accessToken: payload.accessToken, idToken: payload.idToken };
            return activeTokens;
        };
        const coordinatedRestore = typeof navigator !== "undefined" && navigator.locks
            ? navigator.locks.request("bflow-cognito-session-refresh", restore)
            : restore();
        sessionRestore = coordinatedRestore.finally(() => { sessionRestore = null; });
    }
    return sessionRestore;
};

export const getIdTokenClaims = () => { const tokens = getStoredCognitoTokens(); return tokens ? decodeJwtPayload(tokens.idToken) : null; };
export const isFederatedIdentity = () => { const identities = getIdTokenClaims()?.identities; return Array.isArray(identities) && identities.length > 0; };
export const beginHostedPage = (page: "login" | "signup" | "forgotPassword") => {
    assertOAuthConfiguration();
    const query = new URLSearchParams({ client_id: config.COGNITO_CLIENT_ID, response_type: "code", scope: authorizationScope(), redirect_uri: config.VITE_COGNITO_REDIRECT_SIGN_IN });
    window.location.assign(`${domain()}/${page}?${query.toString()}`);
};
export const beginLogout = () => {
    assertOAuthConfiguration();
    clearStoredCognitoTokens();
    // Prevent a protected-route SSO probe from silently restoring the session
    // immediately after Cognito redirects back to the app.
    sessionStorage.setItem(silentProbeKey, Date.now().toString());
    const query = new URLSearchParams({
        client_id: config.COGNITO_CLIENT_ID,
        logout_uri: config.VITE_COGNITO_REDIRECT_SIGN_OUT,
    });
    window.location.assign(`${domain()}/logout?${query.toString()}`);
};

export const revokeServerSession = async () => {
    try {
        await fetch(sessionUrl("/logout"), {
            method: "POST", credentials: "include",
            headers: { "Content-Type": "application/json" }, body: "{}",
        });
    } catch {
        // Continue to Cognito Hosted Logout even if the API cannot be reached.
    } finally {
        clearStoredCognitoTokens();
        notifyOtherTabs("signed-out");
    }
};
