import { authService } from "@/auth/services/authService";
import { consumeRegistrationPassword } from "@/auth/services/pendingRegistrationCredentials";

import { login, type EmailLoginResult } from "../login/login.service";

interface VerifyAccountArgs {
    email: string;
    code: string;
}

export type VerifyAccountResult = EmailLoginResult | {
    status: "confirmed";
    autoLoginFailed?: boolean;
};

export const verifyAccount = async ({ email, code }: VerifyAccountArgs): Promise<VerifyAccountResult> => {
    try {
        await authService.confirmRegister(email, code);
    } catch (error) {
        const cognitoError: { name?: string; message?: string } = typeof error === "object" && error !== null
            ? error as { name?: string; message?: string }
            : {};
        const alreadyConfirmed =
            cognitoError.name === "NotAuthorizedException"
            && /current status is confirmed/i.test(cognitoError.message ?? "");

        if (!alreadyConfirmed) {
            throw error;
        }
    }

    const password = consumeRegistrationPassword(email);
    if (!password) {
        return { status: "confirmed" };
    }

    try {
        // ConfirmSignUp does not create a session, so authenticate with the
        // password held briefly in memory from the registration form.
        return await login(email, password);
    } catch (error) {
        // The account is already confirmed. Preserve that success and let the
        // user continue through the normal login screen if auto-login is down.
        console.warn("Automatic sign-in after account confirmation failed:", error);
        return { status: "confirmed", autoLoginFailed: true };
    }
};

export const resendVerificationCode = (email: string) =>
    authService.resendCode(email);
