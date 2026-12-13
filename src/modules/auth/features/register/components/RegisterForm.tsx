import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";

import { rememberRegistrationPassword } from "@/auth/services/pendingRegistrationCredentials";
import { getCognitoErrorMessage } from "@/auth/utils/cognitoErrors";
import { PasswordInput } from "@/modules/auth/components/PasswordInput";
import {
    authErrorClass,
    authFieldClass,
    authHintClass,
    authInputClass,
    authLabelClass,
    authPrimaryButtonClass,
} from "@/modules/auth/utils/authStyles";

interface RegisterCredentials {
    email: string;
    password: string;
    fullName: string;
}

const createRegisterSchema = (t: TFunction) => z.object({
    email: z
        .string()
        .min(1, t("validation.emailRequired"))
        .email(t("validation.emailInvalid")),
    password: z
        .string()
        .min(1, t("validation.passwordRequired"))
        .min(8, t("validation.passwordMin", { min: 8 }))
        .refine((val) => /[A-Z]/.test(val), {
            message: t("validation.passwordUppercase"),
        })
        .refine((val) => /[a-z]/.test(val), {
            message: t("validation.passwordLowercase"),
        })
        .refine((val) => /[0-9!@#$%^&*(),.?":{}|<>]/.test(val), {
            message: t("validation.passwordNumberOrSymbol"),
        }),
    fullName: z.string().min(1, t("validation.fullNameRequired")),
});

type RegisterFormInputs = z.infer<ReturnType<typeof createRegisterSchema>>;

interface RegisterFormProps {
    onRegisterUser: (data: RegisterCredentials) => Promise<unknown>;
    isLoading: boolean;
}

export const RegisterForm = ({
    onRegisterUser,
    isLoading,
}: RegisterFormProps) => {
    const { t } = useTranslation();
    const registerSchema = createRegisterSchema(t);
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitted },
    } = useForm<RegisterFormInputs>({
        resolver: zodResolver(registerSchema),
        mode: "onSubmit",
    });

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const planId = searchParams.get("plan");

    const onInternalSubmit = async (data: RegisterFormInputs) => {
        try {
            await toast.promise(onRegisterUser(data), {
                loading: t("auth.registerLoading"),
                success: t("auth.registerSuccess"),
                error: (err) => getCognitoErrorMessage(err, t, "auth.registerError"),
            }).unwrap();
            rememberRegistrationPassword(data.email, data.password);
            const verifyParams = new URLSearchParams({
                email: data.email.trim().toLowerCase(),
            });
            if (planId) {
                verifyParams.set("plan", planId);
            }
            void navigate(`/auth/verify-account?${verifyParams.toString()}`);
        } catch (err) {
            // Check if user already exists
            if (
                typeof err === "object" &&
                err !== null &&
                (err as { name?: string }).name === "UsernameExistsException"
            ) {
                setTimeout(() => {
                    const loginParams = new URLSearchParams({
                        email: data.email.trim().toLowerCase(),
                    });
                    if (planId) {
                        loginParams.set("plan", planId);
                    }
                    void navigate(`/auth/login?${loginParams.toString()}`);
                }, 1500);
            }
        }
    };

    return (
        <form
            noValidate
            onSubmit={(e) => {
                void handleSubmit(onInternalSubmit)(e);
            }}
            className="flex flex-col gap-4"
        >
            <div className={authFieldClass}>
                <label className={authLabelClass} htmlFor="txtFullName">
                    {t("auth.fullName")}
                </label>
                <input
                    id="txtFullName"
                    autoComplete="name"
                    disabled={isLoading}
                    {...register("fullName")}
                    placeholder={t("auth.namePlaceholder")}
                    className={authInputClass}
                />
                {isSubmitted && errors.fullName && (
                    <p className={authErrorClass}>{errors.fullName.message}</p>
                )}
            </div>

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
                <label className={authLabelClass} htmlFor="txtPassword">
                    {t("auth.password")}
                </label>
                <PasswordInput
                    id="txtPassword"
                    autoComplete="new-password"
                    disabled={isLoading}
                    {...register("password")}
                    placeholder={t("auth.passwordPlaceholder")}
                />
                {isSubmitted && errors.password ? (
                    <p className={authErrorClass}>{errors.password.message}</p>
                ) : (
                    <p className={authHintClass}>
                        {t("auth.passwordRequirements")}
                    </p>
                )}
            </div>

            <button type="submit" className={`mt-2 ${authPrimaryButtonClass}`} disabled={isLoading}>
                {isLoading ? t("auth.registerLoading") : t("auth.registerButton")}
            </button>
        </form>
    );
};
