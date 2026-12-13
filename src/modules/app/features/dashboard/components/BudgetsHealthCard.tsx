import { CreditCard } from "lucide-react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

import type { BudgetHealth } from "../interfaces/dashboard";
import { getBudgetHealthStatusStyle } from "../utils/budgetHealthStatus";
import {
    dashboardCardClass,
    dashboardLabelClass,
} from "../utils/dashboardCard";

import { formatterDynamicDate } from "@/utils/formatters/formatDynamicDate";
import { formatCurrency } from "@/utils/formatters/formatCurrency";
import { Button } from "@/components/controls/Button";
import { CustomEmptyState } from "@/components/custom/CustomEmptyState";
import { RolldownNumber } from "@/components/RolldownNumber";

interface BudgetsHealthCardProps {
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
    budgets: BudgetHealth[];
    onReviewBudgets?: () => void;
}

export const BudgetsHealthCard = ({
    isLoading,
    isError,
    onRetry,
    budgets,
    onReviewBudgets,
}: BudgetsHealthCardProps) => {
    const navigate = useNavigate();
    const { t } = useTranslation();
    const percentFormatter = new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 2,
    });

    // Navigate to budgets list (or custom handler)
    const handleReview = () => {
        if (onReviewBudgets) {
            onReviewBudgets();
            return;
        }
        void navigate("/app/budgets");
    };

    const handleBudgetClick = (budgetId: string) => {
        void navigate(`/app/budgets/${budgetId}`);
    };

    return (
        <div className={`${dashboardCardClass} flex-1`}>
            <p className={dashboardLabelClass}>{t("dashboard.budgets")}</p>

            <div className="mt-4 flex flex-1 flex-col gap-1">
                {isLoading &&
                    Array.from({ length: 2 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-14 w-full animate-pulse rounded-xl bg-skeleton"
                        />
                    ))}

                {!isLoading && isError && (
                    <div role="alert">
                        <CustomEmptyState
                            title={t("common.loadError")}
                            description={t("common.connectionHint")}
                            Icon={CreditCard}
                            buttonText={t("common.retry")}
                            onButtonClick={onRetry}
                            className="m-0! py-2!"
                        />
                    </div>
                )}

                {!isLoading && !isError && budgets.length === 0 && (
                    <CustomEmptyState
                        title={t("dashboard.noBudgets")}
                        description={t("dashboard.createBudgetHint")}
                        Icon={CreditCard}
                        className="m-0! py-2!"
                    />
                )}

                {!isLoading && !isError &&
                    budgets.map((budget) => {
                        const hasAmounts = budget.spent !== null && budget.spent !== undefined
                            && budget.budgetLimit !== null && budget.budgetLimit !== undefined
                            && budget.budgetLimit > 0;
                        const hasProgress = hasAmounts || (budget.percentage !== null && budget.percentage !== undefined);
                        const percentage = hasAmounts
                            ? (budget.spent! / budget.budgetLimit!) * 100
                            : budget.percentage ?? 0;
                        const barPercentage = Math.max(0, Math.min(100, percentage));
                        const progressColor = budget.color ?? (budget.status === "EXCEEDED" ? "var(--color-danger)" : "var(--color-primary)");

                        return (
                            <button
                                key={budget.id}
                                type="button"
                                onClick={() => handleBudgetClick(budget.id)}
                                className="rounded-xl px-1 py-2 text-left transition-colors hover:bg-light-5 cursor-pointer"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <p className="truncate text-sm font-medium text-light">
                                        {budget.displayName}
                                    </p>
                                    {hasProgress ? (
                                        <RolldownNumber
                                            value={percentage}
                                            formatValue={(value) => t("dashboard.budgetConsumedPercentage", { percentage: percentFormatter.format(value) })}
                                            duration={0.8}
                                            className="shrink-0 text-xs font-semibold text-primary"
                                        />
                                    ) : (
                                        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${getBudgetHealthStatusStyle(budget.status)}`}>
                                            {t(`budgets.status.${budget.status}`, { defaultValue: budget.status })}
                                        </span>
                                    )}
                                </div>
                                {hasProgress ? (
                                    <>
                                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-light-10">
                                            <div className="h-full rounded-full" style={{ width: String(barPercentage) + "%", backgroundColor: progressColor }} />
                                        </div>
                                        <p className="mt-1.5 truncate text-[11px] text-helper">
                                            {hasAmounts
                                                ? t("dashboard.budgetSpent", { spent: formatCurrency(budget.spent!), limit: formatCurrency(budget.budgetLimit!) })
                                                    : t("dashboard.updated", { date: formatterDynamicDate(budget.updatedAt) })}
                                        </p>
                                    </>
                                ) : (
                                    <p className="truncate text-[11px] text-helper">
                                        {t("dashboard.updated", { date: formatterDynamicDate(budget.updatedAt) })}
                                    </p>
                                )}
                            </button>
                        );
                    })}
            </div>

            <Button
                type="button"
                onClick={handleReview}
                text={t("dashboard.reviewBudgets")}
                className="mt-4 w-full"
            />
        </div>
    );
};
