import { expect, test } from "@playwright/test";

test("Google login uses only the client scopes configured for this environment", async ({ page }) => {
    let authorizationUrl = "";
    await page.addInitScript(() => {
        sessionStorage.setItem("bflow.oidc.sso-probe-at", Date.now().toString());
    });
    await page.route("**/oauth2/authorize**", (route) => {
        const url = route.request().url();
        if (new URL(url).searchParams.get("identity_provider") === "Google") {
            authorizationUrl = url;
            return route.abort();
        }
        return route.continue();
    });
    await page.goto("/auth/login");

    await page.getByRole("button", { name: /continuar con google|continue with google/i }).click();
    await expect.poll(() => authorizationUrl).not.toBe("");
    const scopes = new URL(authorizationUrl).searchParams.get("scope")?.split(" ") ?? [];
    expect(scopes).toEqual(expect.arrayContaining(["openid", "email", "profile"]));
    expect(scopes.every((scope) => ["openid", "email", "profile", "aws.cognito.signin.user.admin"].includes(scope))).toBe(true);
    expect(new Set(scopes).size).toBe(scopes.length);
    await expect(page).not.toHaveURL(/\/auth\/undefined\//);
});
