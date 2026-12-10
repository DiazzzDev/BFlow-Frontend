import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight, RefreshCw } from "lucide-react";

import { useSettingsSubscription } from "../../hooks/useSettingsSubscription";

import { SettingsContentCard } from "./SettingsContentCard";

import { Button } from "@/components/controls/Button";
import { Select } from "@/components/controls/Select";

interface SettingsSubscriptionSectionProps {
    onCancelSubscription: () => void;
}

export const SettingsSubscriptionSection = ({
    onCancelSubscription,
}: SettingsSubscriptionSectionProps) => {
    const { t } = useTranslation();
    const [historyStatus, setHistoryStatus] = useState("ALL");
    const [historyPlan, setHistoryPlan] = useState("ALL");
    const [historyOrder, setHistoryOrder] = useState("NEWEST");
    const {
        subscription,
        statusLabel,
        summary,
        endDate,
        daysRemaining,
        daysRemainingHint,
        canCancel,
        history,
        isLoading,
        isError,
        refetch,
    } = useSettingsSubscription();
    const paidHistory = useMemo(() => history
        .filter((item) => !item.planCode.trim().toUpperCase().includes("FREE"))
        .filter((item) => historyStatus === "ALL" || item.status === historyStatus)
        .filter((item) => historyPlan === "ALL" || item.billingPeriod === historyPlan)
        .sort((a, b) => {
            const first = a.startsAtTimestamp;
            const second = b.startsAtTimestamp;
            return historyOrder === "NEWEST" ? second - first : first - second;
        }), [history, historyStatus, historyPlan, historyOrder]);
    const historyStatuses = [...new Set(history
        .filter((item) => !item.planCode.trim().toUpperCase().includes("FREE"))
        .map((item) => item.status)
        .filter((status): status is NonNullable<typeof status> => Boolean(status)))];

    return (
        <SettingsContentCard
            title={t("settings.subscription")}
        >
            {isLoading ? (
                <div className="space-y-4 animate-pulse">
                    <div className="h-6 w-44 rounded bg-light-10" />
                    <div className="h-20 rounded-xl bg-light-5" />
                </div>
            ) : !subscription ? (
                <p className="rounded-xl border border-light-10 bg-surface-hard/40 px-4 py-3 text-sm text-helper">
                    {t("settings.noSubscription")}
                </p>
            ) : (
                <div className="flex flex-col">
                    <div className="flex flex-col items-start justify-between gap-4 pb-5 sm:flex-row sm:items-center">
                        <div>
                            <p className="text-base font-semibold text-light">
                                {subscription.planName}
                                {statusLabel ? (
                                    <span className="ml-2 rounded-full bg-primary-10 px-2 py-0.5 text-xs font-medium text-primary">
                                        {statusLabel}
                                    </span>
                                ) : null}
                            </p>
                            {endDate ? (
                                <p className="mt-1 text-sm text-helper">
                                    {t("settings.subscriptionEndsAt", { date: endDate })}
                                </p>
                            ) : null}
                            {summary ? (
                                <p className="mt-2 max-w-2xl text-sm text-helper">
                                    {summary}
                                </p>
                            ) : null}
                        </div>
                        {daysRemaining !== null ? (
                            <div className="text-left sm:text-right">
                                <p className="text-3xl font-semibold tracking-tight text-light">
                                    {t("settings.subscriptionDays", { count: daysRemaining })}
                                </p>
                                <p className="text-sm text-helper">
                                    {daysRemainingHint}
                                </p>
                            </div>
                        ) : null}
                    </div>

                    <div className="divide-y divide-light-10 border-t border-light-10">
                        <div className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <h3 className="text-sm font-semibold text-light">
                                    {t("settings.subscriptionPlansAndPayments")}
                                </h3>
                                <p className="mt-1 text-sm text-helper">
                                    {t("settings.subscriptionPlansAndPaymentsDescription")}
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="primary"
                                text={t("settings.subscriptionViewPlans")}
                                icon={<ChevronRight className="h-4 w-4" />}
                                iconPosition="end"
                                href="/#pricing"
                                className="w-full sm:w-auto"
                            />
                        </div>

                        <div className="flex flex-col gap-4 py-5">
                            <div>
                                <h3 className="text-sm font-semibold text-light">
                                    {t("settings.subscriptionHistory")}
                                </h3>
                                <p className="mt-1 text-sm text-helper">
                                    {t("settings.subscriptionHistoryDescription")}
                                </p>
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <label className="text-xs font-medium text-helper" htmlFor="subscription-history-order">
                                    {t("settings.subscriptionHistoryOrder")}
                                    <Select
                                        id="subscription-history-order"
                                        value={historyOrder}
                                        onChange={(event) => setHistoryOrder(event.target.value)}
                                        className="mt-1"
                                    >
                                        <option value="NEWEST">{t("settings.subscriptionHistoryNewest")}</option>
                                        <option value="OLDEST">{t("settings.subscriptionHistoryOldest")}</option>
                                    </Select>
                                </label>
                                <label className="text-xs font-medium text-helper" htmlFor="subscription-history-status">
                                    {t("settings.subscriptionHistoryStatusFilter")}
                                    <Select
                                        id="subscription-history-status"
                                        value={historyStatus}
                                        onChange={(event) => setHistoryStatus(event.target.value)}
                                        className="mt-1"
                                    >
                                        <option value="ALL">{t("settings.subscriptionHistoryAllStatuses")}</option>
                                        {historyStatuses.map((status) => (
                                            <option key={status} value={status}>{t(`subscription.status.${status}`)}</option>
                                        ))}
                                    </Select>
                                </label>
                                <label className="text-xs font-medium text-helper" htmlFor="subscription-history-plan">
                                    {t("settings.subscriptionHistoryPlanFilter")}
                                    <Select
                                        id="subscription-history-plan"
                                        value={historyPlan}
                                        onChange={(event) => setHistoryPlan(event.target.value)}
                                        className="mt-1"
                                    >
                                        <option value="ALL">{t("settings.subscriptionHistoryAllPlans")}</option>
                                        <option value="MONTHLY">{t("settings.subscriptionHistoryMonthly")}</option>
                                        <option value="YEARLY">{t("settings.subscriptionHistoryYearly")}</option>
                                    </Select>
                                </label>
                            </div>
                            {isError ? (
                                <Button type="button" variant="outline" text={t("common.retry")} icon={<RefreshCw className="h-4 w-4" />} onClick={() => { void refetch(); }} className="w-full sm:w-auto" />
                            ) : paidHistory.length > 0 ? (
                                <div className="overflow-x-auto rounded-xl border border-light-10">
                                    <table className="w-full min-w-170 text-left text-sm">
                                        <thead className="bg-light-5 text-xs uppercase tracking-wide text-helper">
                                            <tr>
                                                <th scope="col" className="px-4 py-3 font-medium">{t("settings.subscriptionHistoryPlan")}</th>
                                                <th scope="col" className="px-4 py-3 font-medium">{t("settings.subscriptionHistoryStatus")}</th>
                                                <th scope="col" className="px-4 py-3 font-medium">{t("settings.subscriptionHistoryAmount")}</th>
                                                <th scope="col" className="px-4 py-3 font-medium">{t("settings.subscriptionHistoryStartedAt")}</th>
                                                <th scope="col" className="px-4 py-3 font-medium">{t("settings.subscriptionHistoryEndedAt")}</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-light-10">
                                            {paidHistory.map((item) => (
                                                <tr key={item.id ?? `${item.planCode}-${item.startsAt}`} className="transition-colors hover:bg-light-5/60">
                                                    <td className="px-4 py-3 font-medium text-light">{item.planName}</td>
                                                    <td className="px-4 py-3">
                                                        {item.status ? (
                                                            <span className="rounded-full bg-primary-10 px-2 py-1 text-xs font-medium text-primary">
                                                                {t(`subscription.status.${item.status}`)}
                                                            </span>
                                                        ) : "—"}
                                                    </td>
                                                    <td className="px-4 py-3 tabular-nums text-light">{item.billingAmount ?? "—"}</td>
                                                    <td className="px-4 py-3 whitespace-nowrap text-helper">{item.startsAt ?? "—"}</td>
                                                    <td className="px-4 py-3 whitespace-nowrap text-helper">{item.endsAt ?? t("settings.subscriptionHistoryOngoing")}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className="rounded-xl border border-light-10 bg-surface-hard/40 px-4 py-3 text-sm text-helper">
                                    {t("settings.subscriptionHistoryNoResults")}
                                </p>
                            )}
                        </div>

                        {canCancel ? (
                            <div className="flex flex-col gap-4 pt-5 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <h3 className="text-sm font-semibold text-light">
                                        {t("subscription.cancel")}
                                    </h3>
                                    <p className="mt-1 text-sm text-helper">
                                        {t("settings.subscriptionCancelDescription")}
                                    </p>
                                </div>
                                <Button
                                    type="button"
                                    variant="outline"
                                    text={t("subscription.cancel")}
                                    onClick={onCancelSubscription}
                                    className="w-full sm:w-auto"
                                />
                            </div>
                        ) : null}
                    </div>
                </div>
            )}
        </SettingsContentCard>
    );
};
