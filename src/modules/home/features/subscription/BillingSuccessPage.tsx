import { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import { getActiveLanguage } from "@/i18n/i18n";
import { formatCurrency } from "@/utils/formatters/formatCurrency";

import { getCurrentSubscription } from "./subscription.service";

type State = "loading" | "trial" | "active" | "processing" | "error";

type SubscriptionDetails = {
    status: string;
    planName: string;
    billingAmount: number;
    billingPeriod: "MONTHLY" | "YEARLY";
    trialEndsAt: string | null;
};

/** The redirect is informational; Polar's signed webhook remains authoritative. */
export const BillingSuccessPage = () => {
    const { t } = useTranslation();
    const language = getActiveLanguage();
    const [state, setState] = useState<State>("loading");
    const [subscription, setSubscription] = useState<SubscriptionDetails | null>(null);

    useEffect(() => {
        let cancelled = false;
        const poll = async () => {
            for (let attempt = 0; attempt < 4; attempt += 1) {
                try {
                    const response = await getCurrentSubscription();
                    if (response.data.status === "ACTIVE") {
                        if (!cancelled) {
                            setSubscription(response.data);
                            const trialEnd = response.data.trialEndsAt
                                ? new Date(response.data.trialEndsAt).getTime()
                                : 0;
                            setState(trialEnd > Date.now() ? "trial" : "active");
                        }
                        return;
                    }
                } catch {
                    // Keep polling briefly: the webhook can arrive after redirect.
                }
                await new Promise((resolve) => setTimeout(resolve, 1500));
            }
            if (!cancelled) {
                setState("processing");
            }
        };
        void poll();
        return () => { cancelled = true; };
    }, []);

    const trialEndDate = subscription?.trialEndsAt
        ? new Intl.DateTimeFormat(language === "es" ? "es-SV" : "en-US", {
              day: "numeric",
              month: "long",
              year: "numeric",
          }).format(new Date(subscription.trialEndsAt))
        : "";
    const amount = subscription
        ? formatCurrency(subscription.billingAmount, "USD", language)
        : "";
    const period = subscription?.billingPeriod
        ? t(`subscription.interval.${subscription.billingPeriod}`)
        : "";
    const title = state === "trial"
        ? t("subscription.trialSuccessTitle")
        : state === "active"
            ? t("subscription.activeSuccessTitle")
            : state === "processing"
                ? t("subscription.processingTitle")
                : state === "error"
                    ? t("subscription.lookupErrorTitle")
                    : t("subscription.confirmingTitle");
    const description = state === "trial"
        ? t("subscription.trialSuccessDescription", {
              date: trialEndDate,
              amount,
              period,
          })
        : state === "active"
            ? t("subscription.activeSuccessDescription")
            : state === "processing"
                ? t("subscription.processingDescription")
                : state === "error"
                    ? t("subscription.lookupErrorDescription")
                    : t("subscription.confirmingDescription");
    const isConfirmed = state === "trial" || state === "active";

    return (
        <main className="flex min-h-[68vh] items-center justify-center bg-surface-hard px-4 py-12 text-light">
            <section className="w-full max-w-xl rounded-3xl border border-light-10 bg-surface p-7 shadow-xl sm:p-10" aria-live="polite">
                <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-success-10 text-success">
                    {isConfirmed ? (
                        <svg className="h-14 w-14 animate-check-pop" viewBox="0 0 64 64" fill="none" aria-hidden="true">
                            <circle className="animate-check-circle" cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="2.5" />
                            <path className="animate-check-stroke" d="m19 33 9 9 18-19" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    ) : (
                        <LoaderCircle className="h-12 w-12 animate-spin text-primary" aria-hidden="true" />
                    )}
                </div>
                <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                    {isConfirmed ? t("subscription.confirmedEyebrow") : t("subscription.confirmingEyebrow")}
                </p>
                <h1 className="mt-2 text-center text-2xl font-bold sm:text-3xl">{title}</h1>
                <p className="mx-auto mt-3 max-w-md text-center text-helper">{description}</p>
                {isConfirmed && subscription ? (
                    <div className="mx-auto mt-7 max-w-sm rounded-2xl border border-light-10 bg-surface-hard/60 p-4 text-center">
                        <p className="font-semibold text-light">{subscription.planName}</p>
                        <p className="mt-1 text-sm text-helper">
                            {amount} · {t("subscription.interval.every")} {period}
                        </p>
                        {state === "active" ? (
                            <p className="mt-2 text-xs font-medium text-success">{t("subscription.paymentConfirmed")}</p>
                        ) : null}
                    </div>
                ) : null}
                <div className="mt-8 flex justify-center">
                    <Link className="inline-flex rounded-xl bg-primary px-5 py-3 font-medium text-white transition-colors hover:bg-primary-dark" to="/app/settings">
                    {t("subscription.viewSubscription")}
                    </Link>
                </div>
            </section>
        </main>
    );
};
