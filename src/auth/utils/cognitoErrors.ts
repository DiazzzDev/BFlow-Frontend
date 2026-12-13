/**
 * Maps AWS Cognito Auth errors to translated, user-friendly messages while
 * keeping the original error available in the console.
 */
import type { TFunction } from "i18next";

export const getCognitoErrorMessage = (
    error: unknown,
    t: TFunction,
    fallbackKey = "auth.errors.unexpected",
): string => {
    // These are handled form errors; logging them at error level makes expected
    // validation failures look like uncaught application exceptions.
    console.warn("[Cognito Auth Error Detail]:", error);

    const translate = (key: string, fallback = key): string => {
        try {
            const translated = t(key, { defaultValue: fallback });
            return typeof translated === "string" && translated.length > 0 ? translated : fallback;
        } catch {
            return fallback;
        }
    };

    if (typeof error !== "object" || error === null) {
        return typeof error === "string" ? error : translate(fallbackKey);
    }

    const errObj = error as { name?: string; code?: string; message?: unknown };
    const name = typeof errObj.name === "string"
        ? errObj.name
        : typeof errObj.code === "string"
            ? errObj.code
            : "";
    const message = typeof errObj.message === "string" ? errObj.message : "";

    switch (name) {
        case "UsernameExistsException":
            return translate("auth.errors.emailAlreadyRegistered");
        case "InvalidPasswordException":
            return translate("auth.errors.passwordPolicy");
        case "InvalidParameterException":
            if (/password/i.test(message)) {
                return translate("auth.errors.passwordPolicy");
            }
            if (/email/i.test(message)) {
                return translate("auth.errors.invalidEmail");
            }
            return translate("auth.errors.invalidData");
        case "CodeMismatchException":
            return translate("auth.errors.invalidVerificationCode");
        case "ExpiredCodeException":
            return translate("auth.errors.expiredVerificationCode");
        case "LimitExceededException":
        case "TooManyRequestsException":
            return translate("auth.errors.tooManyAttempts");
        case "UserNotFoundException":
            return translate("auth.errors.userNotFound");
        case "UserNotConfirmedException":
            return translate("auth.errors.userNotConfirmed");
        case "NotAuthorizedException":
            if (/current status is confirmed/i.test(message)) {
                return translate("auth.errors.accountAlreadyConfirmed");
            }
            return translate("auth.errors.invalidCredentials");
        case "CodeDeliveryFailureException":
            return translate("auth.errors.codeDeliveryFailed");
        default:
            if (/password does not conform/i.test(message)) {
                return translate("auth.errors.passwordPolicy");
            }
            if (/user is not confirmed/i.test(message)) {
                return translate("auth.errors.userNotConfirmed");
            }
            return message || translate(fallbackKey);
    }
};
