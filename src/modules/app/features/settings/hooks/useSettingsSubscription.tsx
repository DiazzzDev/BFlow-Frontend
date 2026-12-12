import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";

import { getMySubscriptions } from "../settings.service";

import { useAuthStore } from "@/auth/authStore";
import type { SubscriptionStatus, UserSubscription } from "@/auth/InternalUser";
import { getActiveLanguage } from "@/i18n/i18n";
import { formatCurrency } from "@/utils/formatters/formatCurrency";
import { capitalizeDateLabel } from "@/utils/formatters/capitalizeDateLabel";

const formatSubscriptionDate = (date: string | null | undefined, language: string): string | null => {
    if (!date) {
        return null;
    }

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return null;
    }

    const label = new Intl.DateTimeFormat(language === "es" ? "es-SV" : "en-US", {
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(parsedDate);
    return capitalizeDateLabel(label, language);
};

const getDaysRemaining = (date: string | null | undefined, now: number): number | null => {
    if (!date) {
        return null;
    }

    const targetDate = new Date(date);

    if (Number.isNaN(targetDate.getTime())) {
        return null;
    }

    return Math.max(0, Math.ceil((targetDate.getTime() - now) / 86_400_000));
};

const isFreePlan = (subscription: UserSubscription): boolean => {
    const planCode = subscription.planCode.trim().toUpperCase();
    const planName = subscription.planName.trim().toUpperCase();

    return planCode === "FREE" || planName === "FREE";
};

const statusTranslationKeys = {
    PENDING_ACTIVATION: "subscription.status.PENDING_ACTIVATION",
    ACTIVE: "subscription.status.ACTIVE",
    EXPIRED: "subscription.status.EXPIRED",
    CANCELED: "subscription.status.CANCELED",
    PAST_DUE: "subscription.status.PAST_DUE",
} as const satisfies Record<SubscriptionStatus, string>;

export const useSettingsSubscription = () => {
    const { t } = useTranslation();
    const [now, setNow] = useState<number | null>(null);
    useEffect(() => {
        const timer = window.setTimeout(() => setNow(Date.now()), 0);
        return () => window.clearTimeout(timer);
    }, []);
    const activeLanguage = getActiveLanguage();
    const user = useAuthStore((state) => state.user);
    const userSubscription = user?.subscription ?? null;
    const subscriptionsQuery = useQuery({
        queryKey: ["my-subscriptions"],
        queryFn: getMySubscriptions,
        enabled: Boolean(user),
        staleTime: 60_000,
    });
    const subscriptions = (subscriptionsQuery.data?.data ?? []).map((item) => ({
        ...item,
        // /subscriptions returns billing history and does not include planCode;
        // reuse the synchronized current-plan code when the records match.
        planCode: item.planCode ?? (item.id === userSubscription?.id
            ? userSubscription.planCode
            : item.planName),
    }));
    const subscription = subscriptions.find((item) => item.id === userSubscription?.id)
        ?? subscriptions.find((item) => item.status === "ACTIVE" || item.status === "PENDING_ACTIVATION")
        ?? userSubscription
        ?? null;
    const freePlan = subscription ? isFreePlan(subscription) : true;
    const isTrialing = Boolean(
        now !== null
        && subscription?.status === "ACTIVE"
        && subscription.trialEndsAt
        && new Date(subscription.trialEndsAt).getTime() > now,
    );
    const cancellationScheduled = subscription?.cancelAtPeriodEnd === true;
    const trialEndDate = formatSubscriptionDate(
        subscription?.trialEndsAt,
        activeLanguage,
    );
    const renewalDate = formatSubscriptionDate(
        subscription?.currentPeriodEnd ?? subscription?.nextBillingAt,
        activeLanguage,
    );
    const billingAmount =
        subscription?.billingAmount !== null
        && subscription?.billingAmount !== undefined
        && subscription.billingAmount > 0
            ? formatCurrency(subscription.billingAmount, "USD")
            : null;
    const canCancel =
        Boolean(subscription?.id)
        && !freePlan
        && subscription?.status !== "CANCELED"
        && !cancellationScheduled;
    const history = subscriptions.map((item) => {
        const planDescription = `${item.planCode} ${item.planName}`.toUpperCase();
        const billingPeriod = item.billingPeriod
            ?? (/ANNUAL|ANUAL|YEARLY|YEAR/.test(planDescription) ? "YEARLY" : null)
            ?? (/MONTHLY|MENSUAL|MONTH/.test(planDescription) ? "MONTHLY" : null);

        return {
            id: item.id,
            planCode: item.planCode,
            planName: item.planName,
            status: item.status,
            billingPeriod,
            billingAmount: item.billingAmount === null
                ? null
                : formatCurrency(item.billingAmount, "USD"),
            startsAt: formatSubscriptionDate(item.startsAt, activeLanguage),
            startsAtTimestamp: item.startsAt ? new Date(item.startsAt).getTime() : 0,
            endsAt: formatSubscriptionDate(item.endsAt, activeLanguage),
        };
    });

    return {
        subscription,
        statusLabel: subscription?.status
            ? isTrialing
                ? t("subscription.status.TRIAL")
                : cancellationScheduled
                    ? t("subscription.status.CANCEL_SCHEDULED")
                    : subscription.status === "ACTIVE" && !freePlan
                        ? t("subscription.status.PRO")
                        : t(statusTranslationKeys[subscription.status])
            : null,
        isTrialing,
        cancellationScheduled,
        trialEndDate,
        renewalDate,
        periodLabel: subscription?.billingPeriod
            ? t(`subscription.interval.${subscription.billingPeriod}`)
            : null,
        summary: !subscription
            ? null
            : isTrialing
            ? cancellationScheduled
                ? t("settings.subscriptionTrialCancelled", {
                      date: trialEndDate,
                  })
                : t("settings.subscriptionTrialSummary", {
                      planName: subscription.planName,
                      date: trialEndDate,
                      amount: billingAmount,
                      period: subscription.billingPeriod
                          ? t(`subscription.interval.${subscription.billingPeriod}`)
                          : "",
                  })
            : cancellationScheduled
                ? t("settings.subscriptionCancellationScheduled", {
                      date: formatSubscriptionDate(
                          subscription.endsAt
                              ?? subscription.currentPeriodEnd
                              ?? subscription.nextBillingAt,
                          activeLanguage,
                      ),
                  })
                : subscription.status === "ACTIVE" && !freePlan && renewalDate && billingAmount
                    ? t("settings.subscriptionNextCharge", {
                          amount: billingAmount,
                          date: renewalDate,
                      })
                    : null,
        endDate: isTrialing
            ? trialEndDate
            : cancellationScheduled
                ? formatSubscriptionDate(
                      subscription.endsAt
                          ?? subscription.currentPeriodEnd
                          ?? subscription.nextBillingAt,
                      activeLanguage,
                  )
                : null,
        daysRemaining: !subscription || now === null || (!isTrialing && !cancellationScheduled)
            ? null
            : getDaysRemaining(
                  isTrialing
                      ? subscription.trialEndsAt
                      : subscription.endsAt
                          ?? subscription.currentPeriodEnd
                          ?? subscription.nextBillingAt,
                  now,
              ),
        daysRemainingHint: isTrialing
            ? t("settings.subscriptionTrialDaysHint")
            : t("settings.subscriptionDaysHint"),
        billingAmount,
        canCancel,
        history,
        isLoading: subscriptionsQuery.isLoading,
        isError: subscriptionsQuery.isError,
        refetch: subscriptionsQuery.refetch,
    };
};
