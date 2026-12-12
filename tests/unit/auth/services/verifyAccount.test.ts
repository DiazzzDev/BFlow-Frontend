import { beforeEach, describe, expect, it, vi } from "vitest";

const dependencies = vi.hoisted(() => ({
    confirmRegister: vi.fn(),
    login: vi.fn(),
}));

vi.mock("@/auth/services/authService", () => ({
    authService: { confirmRegister: dependencies.confirmRegister },
}));

vi.mock("@/modules/auth/features/login/login.service", () => ({
    login: dependencies.login,
}));

import {
    clearRegistrationPassword,
    consumeRegistrationPassword,
    rememberRegistrationPassword,
} from "@/auth/services/pendingRegistrationCredentials";
import { verifyAccount } from "@/modules/auth/features/verifyAccount/verifyAccount.service";

describe("verify account flow", () => {
    beforeEach(() => {
        clearRegistrationPassword();
        vi.clearAllMocks();
        dependencies.confirmRegister.mockResolvedValue(undefined);
    });

    it("signs in automatically with the short-lived in-memory registration password", async () => {
        const loginResult = { status: "challenge", challengeName: "SMS_MFA", session: "challenge-session" } as const;
        dependencies.login.mockResolvedValue(loginResult);
        rememberRegistrationPassword(" Test@Example.com ", "Secret123!");

        await expect(verifyAccount({ email: "test@example.com", code: "123456" })).resolves.toEqual(loginResult);
        expect(dependencies.confirmRegister).toHaveBeenCalledWith("test@example.com", "123456");
        expect(dependencies.login).toHaveBeenCalledWith("test@example.com", "Secret123!");
    });

    it("treats Cognito's already-confirmed response as success and signs in", async () => {
        dependencies.confirmRegister.mockRejectedValue({
            name: "NotAuthorizedException",
            message: "User cannot be confirmed. Current status is CONFIRMED",
        });
        dependencies.login.mockResolvedValue({ status: "challenge", challengeName: "SMS_MFA", session: "challenge-session" });
        rememberRegistrationPassword("test@example.com", "Secret123!");

        await expect(verifyAccount({ email: "test@example.com", code: "already-used" })).resolves.toMatchObject({
            status: "challenge",
        });
        expect(dependencies.login).toHaveBeenCalledWith("test@example.com", "Secret123!");
    });

    it("preserves confirmation success when automatic sign-in fails", async () => {
        const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
        dependencies.login.mockRejectedValue(new Error("temporary sign-in failure"));
        rememberRegistrationPassword("test@example.com", "Secret123!");

        await expect(verifyAccount({ email: "test@example.com", code: "123456" })).resolves.toEqual({
            status: "confirmed",
            autoLoginFailed: true,
        });
        expect(warning).toHaveBeenCalledOnce();
        expect(consumeRegistrationPassword("test@example.com")).toBeNull();
        warning.mockRestore();
    });

    it("rejects an invalid or expired code without attempting sign-in", async () => {
        dependencies.confirmRegister.mockRejectedValue({
            name: "ExpiredCodeException",
            message: "Invalid code provided, please request a code again.",
        });
        rememberRegistrationPassword("test@example.com", "Secret123!");

        await expect(verifyAccount({ email: "test@example.com", code: "000000" })).rejects.toMatchObject({
            name: "ExpiredCodeException",
        });
        expect(dependencies.login).not.toHaveBeenCalled();
    });

    it("returns confirmed when registration credentials are unavailable after reload", async () => {
        await expect(verifyAccount({ email: "test@example.com", code: "123456" })).resolves.toEqual({
            status: "confirmed",
        });
        expect(dependencies.login).not.toHaveBeenCalled();
    });
});
