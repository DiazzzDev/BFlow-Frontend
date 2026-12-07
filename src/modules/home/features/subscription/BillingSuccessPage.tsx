import { useEffect, useState } from "react";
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
            if (!cancelled) setState("processing");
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

    return (
        <main className="flex min-h-[68vh] items-center justify-center bg-surface-hard px-4 text-light">
            <section className="w-full max-w-lg rounded-3xl border border-light-10 bg-surface p-8 text-center shadow-xl">
                <h1 className="text-2xl font-bold">{title}</h1>
                <p className="mt-3 text-helper">{description}</p>
                <Link className="mt-7 inline-flex rounded-xl bg-primary px-5 py-3 font-medium text-white" to="/app/settings">
                    {t("subscription.viewSubscription")}
                </Link>
            </section>
        </main>
    );
};
