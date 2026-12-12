import { useTranslation } from "react-i18next";
import { useLocation, useSearchParams } from "react-router";

import { LoginForm } from "./components/LoginForm";
import { useLogin } from "./hooks/useLogin";

import { AuthCard } from "@/modules/auth/components/AuthCard";
import { AuthDivider } from "@/modules/auth/components/AuthDivider";
import { AuthSwitchLink } from "@/modules/auth/components/AuthSwitchLink";
import { GoogleButton } from "@/modules/auth/components/GoogleButton";

export const LoginPage = () => {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const location = useLocation();
    const locationState = location.state as { initialChallenge?: { email: string; challengeName: string; session: string } } | null;
    const initialChallenge = locationState?.initialChallenge;
    const planId = searchParams.get("plan");
    const registerPath = planId
        ? `/auth/register?plan=${encodeURIComponent(planId)}`
        : "/auth/register";
    // Shared so Google and the register link are disabled while email login is pending
    const {
        mutateAsync: loginWithEmail,
        continueChallenge,
        isPending: isEmailLoginPending,
    } = useLogin();

    return (
        <AuthCard
            title={t("auth.loginTitle")}
            subtitle={t("auth.loginSubtitle")}
            footer={
                <AuthSwitchLink
                    text={t("auth.noAccount")}
                    linkLabel={t("auth.createFree")}
                    to={registerPath}
                    disabled={isEmailLoginPending}
                />
            }
        >
            <GoogleButton disabled={isEmailLoginPending} />
            <AuthDivider text={t("auth.loginSeparator")} />
            <LoginForm
                onSubmitLogin={loginWithEmail}
                onSubmitChallenge={continueChallenge}
                isLoading={isEmailLoginPending}
                initialChallenge={initialChallenge}
            />
        </AuthCard>
    );
};
