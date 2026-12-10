import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";

import { getCognitoErrorMessage } from "@/auth/utils/cognitoErrors";
import {
    authErrorClass,
    authFieldClass,
    authInputClass,
    authLabelClass,
    authPrimaryButtonClass,
    authTextLinkClass,
} from "@/modules/auth/utils/authStyles";

interface LoginCredentials {
    email: string;
}

type LoginFormInputs = LoginCredentials;

interface LoginFormProps {
    onSubmitLogin: (data: LoginCredentials) => Promise<unknown>;
    isLoading: boolean;
}

export const LoginForm = ({ onSubmitLogin, isLoading }: LoginFormProps) => {
    const { t } = useTranslation();
    const loginSchema = z.object({
        email: z
            .string()
            .min(1, t("auth.validationEmailRequired"))
            .email(t("auth.validationEmailInvalid")),
    });
    const [params] = useSearchParams();
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitted },
    } = useForm<LoginFormInputs>({
        resolver: zodResolver(loginSchema),
        mode: "onSubmit",
        defaultValues: { email: params.get("email") ?? "" },
    });
    const forgotParams = new URLSearchParams();
    const planId = params.get("plan");
    const email = params.get("email");
    if (planId) {
        forgotParams.set("plan", planId);
    }
    if (email) {
        forgotParams.set("email", email);
    }
    const forgotQuery = forgotParams.toString();
    const forgotPasswordPath = forgotQuery
        ? `/auth/forgot-password?${forgotQuery}`
        : "/auth/forgot-password";

    const onInternalSubmit = async (data: LoginFormInputs) => {
        await toast.promise(onSubmitLogin(data), {
            loading: t("auth.loginLoading"),
            success: t("auth.loginSuccess"),
            error: (err) => getCognitoErrorMessage(err, t, "auth.loginError"),
        }).unwrap();
    };

    return (
        <form
            onSubmit={(e) => {
                void handleSubmit(onInternalSubmit)(e);
            }}
            className="flex flex-col gap-4"
        >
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

            <div className={authFieldClass}>
                <Link
                    to={forgotPasswordPath}
                    className={`self-end text-xs ${authTextLinkClass}`}
                >
                    {t("auth.forgotPassword")}
                </Link>
            </div>

            <button type="submit" className={`mt-2 ${authPrimaryButtonClass}`} disabled={isLoading}>
                {isLoading ? t("auth.loginLoading") : t("auth.signInButton")}
            </button>
        </form>
    );
};
