import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Pencil } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

import { getCognitoErrorMessage } from "@/auth/utils/cognitoErrors";
import type { EmailLoginResult } from "../login.service";
import {
    authErrorClass,
    authFieldClass,
    authInputClass,
    authLabelClass,
    authPrimaryButtonClass,
    authTextLinkClass,
} from "@/modules/auth/utils/authStyles";

interface LoginFormInputs {
    email: string;
    password: string;
    challengeResponse: string;
}

interface LoginChallenge {
    challengeName: string;
    session: string;
}

interface LoginFormProps {
    onSubmitLogin: (data: { email: string; password: string }) => Promise<EmailLoginResult>;
    onSubmitChallenge: (data: {
        email: string;
        challengeName: string;
        session: string;
        responseValue: string;
    }) => Promise<EmailLoginResult>;
    isLoading: boolean;
    initialChallenge?: LoginChallenge;
}

type LoginStep = "email" | "password" | "challenge";

const supportedChallenges = new Set([
    "SOFTWARE_TOKEN_MFA",
    "SMS_MFA",
    "EMAIL_OTP",
    "NEW_PASSWORD_REQUIRED",
]);

export const LoginForm = ({ onSubmitLogin, onSubmitChallenge, isLoading, initialChallenge }: LoginFormProps) => {
    const { t } = useTranslation();
    const [step, setStep] = useState<LoginStep>(initialChallenge ? "challenge" : "email");
    const [challenge, setChallenge] = useState<LoginChallenge | null>(initialChallenge ?? null);
    const loginSchema = z.object({
        email: z
            .string()
            .min(1, t("auth.validationEmailRequired"))
            .email(t("auth.validationEmailInvalid")),
        password: step === "email"
            ? z.string()
            : z.string().min(1, t("auth.validationPasswordRequired")),
        challengeResponse: step === "challenge"
            ? z.string().min(1, t("auth.validationCodeRequired"))
            : z.string(),
    });
    const [params] = useSearchParams();
    const {
        register,
        handleSubmit,
        control,
        setValue,
        formState: { errors, isSubmitted },
    } = useForm<LoginFormInputs>({
        resolver: zodResolver(loginSchema),
        mode: "onSubmit",
        defaultValues: {
            email: params.get("email") ?? "",
            password: "",
            challengeResponse: "",
        },
    });
    const emailValue = useWatch({ control, name: "email" });
    const forgotParams = new URLSearchParams();
    const planId = params.get("plan");
    if (planId) {
        forgotParams.set("plan", planId);
    }
    if (emailValue) {
        forgotParams.set("email", emailValue);
    }
    const forgotQuery = forgotParams.toString();
    const forgotPasswordPath = forgotQuery
        ? `/auth/forgot-password?${forgotQuery}`
        : "/auth/forgot-password";
    const isNewPasswordChallenge = challenge?.challengeName === "NEW_PASSWORD_REQUIRED";

    const onInternalSubmit = async (data: LoginFormInputs) => {
        if (step === "email") {
            setStep("password");
            return;
        }

        if (step === "password") {
            const result = await toast.promise(onSubmitLogin({
                email: data.email,
                password: data.password,
            }), {
                loading: t("auth.loginLoading"),
                success: (outcome) => outcome.status === "challenge"
                    ? t("auth.loginChallenge")
                    : t("auth.loginSuccess"),
                error: (error) => getCognitoErrorMessage(error, t, "auth.loginError"),
            }).unwrap();

            if (result.status === "challenge") {
                setChallenge({ challengeName: result.challengeName, session: result.session });
                setValue("challengeResponse", "");
                setStep("challenge");
            }
            return;
        }

        if (!challenge || !supportedChallenges.has(challenge.challengeName)) {
            toast.error(t("auth.loginChallengeUnsupported"));
            return;
        }

        const result = await toast.promise(onSubmitChallenge({
            email: data.email,
            challengeName: challenge.challengeName,
            session: challenge.session,
            responseValue: data.challengeResponse,
        }), {
            loading: t("auth.verifyingLogin"),
            success: (outcome) => outcome.status === "challenge"
                ? t("auth.loginChallenge")
                : t("auth.loginSuccess"),
            error: (error) => getCognitoErrorMessage(error, t, "auth.loginError"),
        }).unwrap();

        if (result.status === "challenge") {
            setChallenge({ challengeName: result.challengeName, session: result.session });
            setValue("challengeResponse", "");
        }
    };

    const returnToPreviousStep = () => {
        if (step === "challenge") {
            setChallenge(null);
            setValue("challengeResponse", "");
            setStep("password");
            return;
        }
        setValue("password", "");
        setStep("email");
    };

    return (
        <form
            noValidate
            onSubmit={(event) => {
                void handleSubmit(onInternalSubmit)(event);
            }}
            className="flex flex-col gap-4"
        >
            {step === "email" ? (
                <div className={authFieldClass}>
                    <label className={authLabelClass} htmlFor="txtEmail">
                        {t("auth.email")}
                    </label>
                    <input
                        id="txtEmail"
                        type="email"
                        autoComplete="email"
                        disabled={isLoading}
                        {...register("email")}
                        placeholder={t("auth.emailPlaceholder")}
                        className={authInputClass}
                    />
                    {isSubmitted && errors.email && (
                        <p className={authErrorClass}>{errors.email.message}</p>
                    )}
                </div>
            ) : (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-light-10 bg-surface-hard/40 px-3.5 py-3">
                    <div className="min-w-0">
                        <p className="text-xs text-helper">{t("auth.email")}</p>
                        <p className="truncate text-sm font-medium text-light">{emailValue}</p>
                    </div>
                    <button
                        type="button"
                        aria-label={t("auth.changeEmail")}
                        title={t("auth.changeEmail")}
                        disabled={isLoading}
                        onClick={returnToPreviousStep}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-helper hover:bg-light-5 hover:text-light disabled:opacity-50"
                    >
                        <Pencil className="h-4 w-4" />
                    </button>
                </div>
            )}

            {step === "password" ? (
                <>
                    <div className={authFieldClass}>
                        <label className={authLabelClass} htmlFor="txtPassword">
                            {t("auth.password")}
                        </label>
                        <input
                            id="txtPassword"
                            type="password"
                            autoComplete="current-password"
                            disabled={isLoading}
                            {...register("password")}
                            placeholder={t("auth.passwordPlaceholder")}
                            className={authInputClass}
                        />
                        {isSubmitted && errors.password && (
                            <p className={authErrorClass}>{errors.password.message}</p>
                        )}
                    </div>
                    <Link
                        to={forgotPasswordPath}
                        className={`self-end text-xs ${authTextLinkClass}`}
                    >
                        {t("auth.forgotPassword")}
                    </Link>
                </>
            ) : null}

            {step === "challenge" ? (
                <div className={authFieldClass}>
                    <label className={authLabelClass} htmlFor="txtLoginChallenge">
                        {isNewPasswordChallenge ? t("auth.newPassword") : t("auth.verificationCode")}
                    </label>
                    <input
                        id="txtLoginChallenge"
                        type={isNewPasswordChallenge ? "password" : "text"}
                        inputMode={isNewPasswordChallenge ? undefined : "numeric"}
                        autoComplete={isNewPasswordChallenge ? "new-password" : "one-time-code"}
                        disabled={isLoading}
                        {...register("challengeResponse")}
                        placeholder={isNewPasswordChallenge ? t("auth.passwordPlaceholder") : t("auth.codePlaceholder")}
                        className={authInputClass}
                    />
                    {isSubmitted && errors.challengeResponse && (
                        <p className={authErrorClass}>{errors.challengeResponse.message}</p>
                    )}
                    {!isNewPasswordChallenge && challenge?.challengeName === "SOFTWARE_TOKEN_MFA" ? (
                        <p className="text-xs text-helper">{t("auth.authenticatorCodeHint")}</p>
                    ) : null}
                </div>
            ) : null}

            {step !== "email" ? (
                <button
                    type="button"
                    disabled={isLoading}
                    onClick={returnToPreviousStep}
                    className={`inline-flex items-center gap-2 self-start text-xs ${authTextLinkClass} disabled:opacity-50`}
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {t("auth.back")}
                </button>
            ) : null}

            <button type="submit" className={`mt-2 ${authPrimaryButtonClass}`} disabled={isLoading}>
                {isLoading
                    ? t(step === "challenge" ? "auth.verifyingLogin" : "auth.loginLoading")
                    : t(step === "email"
                        ? "auth.continueWithEmail"
                        : step === "challenge" ? "auth.verifyAndSignIn" : "auth.signInButton")}
            </button>
        </form>
    );
};
