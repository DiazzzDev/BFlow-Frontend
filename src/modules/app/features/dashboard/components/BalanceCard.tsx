import { useTranslation } from "react-i18next";

import { dashboardCardClass, dashboardLabelClass } from "../utils/dashboardCard";

import { AmountDisplay } from "./AmountDisplay";
import { Button } from "@/components/controls/Button";

interface BalanceCardProps {
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
    total: number;
    currency: string;
    monthIncome: number;
    monthExpenses: number;
}

export const BalanceCard = ({
    isLoading,
    isError,
    onRetry,
    total,
    currency,
    monthIncome,
    monthExpenses,
}: BalanceCardProps) => {
    const { t } = useTranslation();

    return (
        <section className={dashboardCardClass}>
            <div className="flex items-center justify-between gap-3">
                <p className={dashboardLabelClass}>{t("dashboard.currentBalance")}</p>
            </div>

            {isError ? (
                <div role="alert" className="mt-5 rounded-xl border border-danger/25 bg-danger/5 p-4">
                    <p className="text-sm font-medium text-light">{t("common.loadError")}</p>
                    <p className="mt-1 text-xs text-helper">{t("common.connectionHint")}</p>
                    <Button type="button" text={t("common.retry")} onClick={onRetry} className="mt-3" />
                </div>
            ) : <>
            {isLoading ? (
                <div className="mt-5 h-14 w-56 animate-pulse rounded-lg bg-skeleton" />
            ) : (
                <div className="mt-4">
                    <AmountDisplay amount={total} currency={currency} numberClassName="text-4xl sm:text-5xl" rollDistance={3} />
                </div>
            )}

            <div className="my-5 border-t border-light-10" />

            <p className="text-xs text-helper">{t("dashboard.monthlySummary")}</p>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:divide-x sm:divide-light-10 sm:gap-0">
                <div className="flex min-w-0 items-center justify-between gap-4 rounded-xl bg-light-5/40 p-4 sm:rounded-none sm:bg-transparent sm:py-2 sm:pl-0 sm:pr-5">
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-light">{t("dashboard.income")}</p>
                        <p className="mt-1 text-xs leading-relaxed text-helper">{t("dashboard.monthlyTotalsContext")}</p>
                    </div>
                    {isLoading ? (
                        <div className="mt-2 h-7 w-28 animate-pulse rounded-md bg-skeleton" />
                    ) : (
                        <div className="flex shrink-0 items-baseline whitespace-nowrap text-info">
                            <span className="shrink-0 text-lg font-semibold sm:text-xl">+</span>
                            <AmountDisplay
                                amount={monthIncome}
                                currency={currency}
                                className="mt-0 text-lg text-info sm:text-xl"
                                decimalClassName="text-info/75"
                            />
                        </div>
                    )}
                </div>
                <div className="flex min-w-0 items-center justify-between gap-4 rounded-xl bg-light-5/40 p-4 sm:rounded-none sm:bg-transparent sm:py-2 sm:pl-5 sm:pr-0">
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-light">{t("dashboard.expenses")}</p>
                        <p className="mt-1 text-xs leading-relaxed text-helper">{t("dashboard.monthlyTotalsContext")}</p>
                    </div>
                    {isLoading ? (
                        <div className="mt-2 h-7 w-28 animate-pulse rounded-md bg-skeleton" />
                    ) : (
                        <div className="flex shrink-0 items-baseline whitespace-nowrap text-danger">
                            <span className="shrink-0 text-lg font-semibold sm:text-xl">-</span>
                            <AmountDisplay
                                amount={monthExpenses}
                                currency={currency}
                                className="mt-0 text-lg text-danger sm:text-xl"
                                decimalClassName="text-danger/75"
                            />
                        </div>
                    )}
                </div>
            </div>
            </>}
        </section>
    );
};
