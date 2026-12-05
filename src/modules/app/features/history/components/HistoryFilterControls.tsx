import { useTranslation } from "react-i18next";

import type { Category } from "@/modules/app/interfaces/Category";
import { CategoryIcon } from "@/components/icons/CategoryIcon";
import { Input } from "@/components/controls/Input";
import { Select } from "@/components/controls/Select";

interface HistoryFilterControlsProps {
    idPrefix: string;
    dateRange: string;
    walletId: string;
    categoryIds: string[];
    minimum: string;
    maximum: string;
    wallets: Array<{ id: string; name: string }>;
    categories: Category[];
    compact?: boolean;
    onDateRangeChange: (value: string) => void;
    onWalletChange: (value: string) => void;
    onCategoryToggle: (id: string) => void;
    onMinimumChange: (value: string) => void;
    onMaximumChange: (value: string) => void;
}

export const HistoryFilterControls = ({
    idPrefix,
    dateRange,
    walletId,
    categoryIds,
    minimum,
    maximum,
    wallets,
    categories,
    compact = false,
    onDateRangeChange,
    onWalletChange,
    onCategoryToggle,
    onMinimumChange,
    onMaximumChange,
}: HistoryFilterControlsProps) => {
    const { t } = useTranslation();
    const categoryGridClass = compact
        ? "grid grid-cols-2 gap-1.5 sm:grid-cols-3"
        : "grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2";

    return (
        <div className={compact ? "grid gap-4 sm:grid-cols-2" : "space-y-5"}>
            <div>
                <label htmlFor={`${idPrefix}-date`} className="mb-2 block text-sm font-medium text-helper">
                    {t("history.dateFilter")}
                </label>
                <Select
                    id={`${idPrefix}-date`}
                    value={dateRange}
                    onChange={(event) => onDateRangeChange(event.target.value)}
                >
                    <option value="ALL">{t("history.allDates")}</option>
                    <option value="THIS_MONTH">{t("history.thisMonth")}</option>
                    <option value="LAST_MONTH">{t("history.lastMonth")}</option>
                    <option value="THIS_YEAR">{t("history.thisYear")}</option>
                </Select>
            </div>

            <div>
                <label htmlFor={`${idPrefix}-wallet`} className="mb-2 block text-sm font-medium text-helper">
                    {t("history.walletFilter")}
                </label>
                <Select
                    id={`${idPrefix}-wallet`}
                    value={walletId}
                    onChange={(event) => onWalletChange(event.target.value)}
                >
                    <option value="ALL">{t("history.allWallets")}</option>
                    {wallets.map((wallet) => (
                        <option key={wallet.id} value={wallet.id}>{wallet.name}</option>
                    ))}
                </Select>
            </div>

            <fieldset className={compact ? "sm:col-span-2" : undefined}>
                <legend className="mb-2 text-sm font-medium text-helper">{t("history.categories")}</legend>
                <div className={categoryGridClass}>
                    {categories.map((category) => {
                        const selected = categoryIds.includes(category.id);
                        const color = category.color || "#64748B";
                        return (
                            <button
                                key={category.id}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => onCategoryToggle(category.id)}
                                className={`flex min-h-10 min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-sm transition-colors ${selected ? "border-primary bg-primary/10 text-light" : "border-transparent text-helper hover:border-light-10 hover:bg-light-5 hover:text-light"}`}
                            >
                                <span
                                    aria-hidden="true"
                                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg"
                                    style={{ color, backgroundColor: `${color}18` }}
                                >
                                    <CategoryIcon icon={category.icon} className="h-4 w-4" />
                                </span>
                                <span className="truncate">{category.name}</span>
                            </button>
                        );
                    })}
                </div>
            </fieldset>

            <fieldset className={compact ? "sm:col-span-2" : undefined}>
                <legend className="mb-2 text-sm font-medium text-helper">{t("history.amount")}</legend>
                <div className="grid grid-cols-2 gap-2">
                    <Input
                        id={`${idPrefix}-minimum`}
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        aria-label={t("history.minimumAmount")}
                        placeholder={t("history.minimumAmount")}
                        value={minimum}
                        onChange={(event) => onMinimumChange(event.target.value)}
                    />
                    <Input
                        id={`${idPrefix}-maximum`}
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        aria-label={t("history.maximumAmount")}
                        placeholder={t("history.maximumAmount")}
                        value={maximum}
                        onChange={(event) => onMaximumChange(event.target.value)}
                    />
                </div>
            </fieldset>
        </div>
    );
};
