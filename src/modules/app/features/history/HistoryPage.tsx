import { useMemo, useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";

import { NewTransactionModal } from "../../components/newTransaction/NewTransactionModal";
import { useDuplicateTransaction } from "../wallets/hooks/useDuplicateTransaction";

import { HistoryFilterControls } from "./components/HistoryFilterControls";
import { HistoryFilters } from "./components/HistoryFilters";
import { HistoryTimeline } from "./components/HistoryTimeline";
import { useGetHistory } from "./hooks/useGetHistory";

import type { Transaction, TransactionType } from "@/modules/app/interfaces/Transaction";
import { Pagination } from "@/components/Pagination";
import { PaginationSelect } from "@/components/PaginationSelect";
import { useDebounce } from "@/hooks/useDebounce";
import { usePaginationParams } from "@/hooks/usePaginationParams";
import { useUpdateSearchParams } from "@/hooks/useUpdateSearchParams";
import { useGetWallets } from "../wallets/hooks/useGetWallets";
import { useGetCategories } from "../settings/hooks/useGetCategories";

const isTransactionType = (value: string | null): value is TransactionType =>
    value === "INCOME" || value === "EXPENSE" || value === "TRANSFER";

const formatDateParam = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const boundsForDates = (start: Date, endExclusive: Date) => ({
    dateFrom: formatDateParam(start),
    dateTo: formatDateParam(new Date(endExclusive.getFullYear(), endExclusive.getMonth(), endExclusive.getDate() - 1)),
    dateFromInstant: start.toISOString(),
    dateToExclusiveInstant: endExclusive.toISOString(),
});

const getDateBounds = (range: string) => {
    const now = new Date();
    if (range === "THIS_MONTH") {
        return boundsForDates(
            new Date(now.getFullYear(), now.getMonth(), 1),
            new Date(now.getFullYear(), now.getMonth() + 1, 1),
        );
    }
    if (range === "LAST_MONTH") {
        return boundsForDates(
            new Date(now.getFullYear(), now.getMonth() - 1, 1),
            new Date(now.getFullYear(), now.getMonth(), 1),
        );
    }
    if (range === "THIS_YEAR") {
        return boundsForDates(
            new Date(now.getFullYear(), 0, 1),
            new Date(now.getFullYear() + 1, 0, 1),
        );
    }
    return { dateFrom: null, dateTo: null, dateFromInstant: null, dateToExclusiveInstant: null };
};

const normalizedAmount = (value: string) => {
    if (!value.trim()) {
        return null;
    }
    const amount = Number(value);
    return Number.isFinite(amount) && amount >= 0 ? String(amount) : null;
};

export const HistoryPage = () => {
    const { t } = useTranslation();
    const [params] = useSearchParams();
    const { updateSearchParams } = useUpdateSearchParams();
    const query = params.get("query") || "";
    const debouncedQuery = useDebounce(query, 500);
    const typeParam = params.get("type");
    const selectedType = typeParam && typeParam !== "ALL" ? typeParam : "ALL";
    const transactionType = isTransactionType(typeParam) ? typeParam : null;
    const { apiPage, limit } = usePaginationParams();

    const [viewTransaction, setViewTransaction] = useState<Transaction | null>(null);
    const [dateRange, setDateRange] = useState("ALL");
    const [walletId, setWalletId] = useState("ALL");
    const [categoryIds, setCategoryIds] = useState<string[]>([]);
    const [minimum, setMinimum] = useState("");
    const [maximum, setMaximum] = useState("");
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

    const debouncedMinimum = useDebounce(minimum, 350);
    const debouncedMaximum = useDebounce(maximum, 350);
    const dateBounds = useMemo(() => getDateBounds(dateRange), [dateRange]);
    const { data: ownWallets } = useGetWallets("MINE", "", 0, 50);
    const { data: sharedWallets } = useGetWallets("SHARED", "", 0, 50);
    const { data: categoriesResponse } = useGetCategories();
    const wallets = [...(ownWallets?.data.content ?? []), ...(sharedWallets?.data.content ?? [])];
    const categories = categoriesResponse?.data ?? [];

    const { data: historyResponse, isLoading } = useGetHistory({
        query: debouncedQuery,
        type: transactionType,
        dateFrom: dateBounds.dateFrom,
        dateTo: dateBounds.dateTo,
        dateFromInstant: dateBounds.dateFromInstant,
        dateToExclusiveInstant: dateBounds.dateToExclusiveInstant,
        filterWalletId: walletId === "ALL" ? null : walletId,
        categoryIds,
        minimumAmount: normalizedAmount(debouncedMinimum),
        maximumAmount: normalizedAmount(debouncedMaximum),
        page: apiPage,
        size: limit,
    });
    const { duplicateTransaction, isPending: isDuplicating } = useDuplicateTransaction();

    const transactions = historyResponse?.data.content ?? [];
    const totalTransactions = historyResponse?.data.totalElements ?? 0;
    const totalPages = historyResponse?.data.totalPages ?? 0;
    const numberOfElements = historyResponse?.data.numberOfElements ?? transactions.length;
    const activeFilterCount =
        Number(dateRange !== "ALL") +
        Number(walletId !== "ALL") +
        Number(categoryIds.length > 0) +
        Number(Boolean(minimum.trim())) +
        Number(Boolean(maximum.trim()));

    const resetToFirstPage = () => {
        if (apiPage > 0) {
            updateSearchParams({ page: null }, { replace: true });
        }
    };

    const changeDateRange = (value: string) => {
        setDateRange(value);
        resetToFirstPage();
    };
    const changeWallet = (value: string) => {
        setWalletId(value);
        resetToFirstPage();
    };
    const toggleCategory = (id: string) => {
        setCategoryIds((current) => current.includes(id)
            ? current.filter((categoryId) => categoryId !== id)
            : [...current, id]);
        resetToFirstPage();
    };
    const changeMinimum = (value: string) => {
        setMinimum(value);
        resetToFirstPage();
    };
    const changeMaximum = (value: string) => {
        setMaximum(value);
        resetToFirstPage();
    };
    const clearFilters = () => {
        setDateRange("ALL");
        setWalletId("ALL");
        setCategoryIds([]);
        setMinimum("");
        setMaximum("");
        resetToFirstPage();
    };

    const filterProps = {
        dateRange,
        walletId,
        categoryIds,
        minimum,
        maximum,
        wallets,
        categories,
        onDateRangeChange: changeDateRange,
        onWalletChange: changeWallet,
        onCategoryToggle: toggleCategory,
        onMinimumChange: changeMinimum,
        onMaximumChange: changeMaximum,
    };

    return (
        <div className="h-full min-h-0 overflow-y-auto px-4 py-6 sm:px-8">
            <main className="mx-auto max-w-7xl">
                <header className="mb-8">
                    <h1 className="text-3xl font-semibold tracking-tight text-light">{t("history.title")}</h1>
                    <p className="mt-1.5 text-base text-helper">{t("history.subtitle")}</p>
                </header>

                <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(250px,0.9fr)_minmax(0,2.2fr)] lg:gap-7">
                    <aside className="hidden min-w-0 self-start rounded-2xl border border-light-10 bg-surface-hard/50 p-5 lg:sticky lg:top-5 lg:block">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-light">{t("history.filtersTitle")}</h2>
                            <button type="button" onClick={clearFilters} className="min-h-11 text-sm font-semibold text-primary">
                                {t("history.clearFilters")}
                            </button>
                        </div>
                        <HistoryFilterControls idPrefix="history-desktop" {...filterProps} />
                    </aside>

                    <section className="min-w-0">
                        <HistoryFilters selectedType={selectedType} />

                        <div className="mb-5 lg:hidden">
                            <button
                                type="button"
                                aria-expanded={mobileFiltersOpen}
                                aria-controls="history-mobile-filters"
                                onClick={() => setMobileFiltersOpen((open) => !open)}
                                className="flex min-h-11 w-full items-center justify-between rounded-xl border border-light-10 bg-surface px-3.5 text-sm font-medium text-light transition-colors hover:border-light-25"
                            >
                                <span className="flex items-center gap-2">
                                    <SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-helper" />
                                    {t("history.filtersTitle")}
                                    {activeFilterCount > 0 ? (
                                        <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                                            {activeFilterCount}
                                        </span>
                                    ) : null}
                                </span>
                                <ChevronDown className={`h-4 w-4 text-helper transition-transform ${mobileFiltersOpen ? "rotate-180" : ""}`} />
                            </button>
                            <div
                                id="history-mobile-filters"
                                hidden={!mobileFiltersOpen}
                                className="mt-3 rounded-xl border border-light-10 bg-surface-hard/40 p-3.5 sm:p-4"
                            >
                                <div className="mb-3 flex items-center justify-between">
                                    <h2 className="text-sm font-semibold text-light">{t("history.filtersTitle")}</h2>
                                    <button type="button" onClick={clearFilters} className="min-h-10 px-2 text-sm font-semibold text-primary">
                                        {t("history.clearFilters")}
                                    </button>
                                </div>
                                <HistoryFilterControls idPrefix="history-mobile" compact {...filterProps} />
                            </div>
                        </div>

                        <HistoryTimeline
                            transactions={transactions}
                            isLoading={isLoading}
                            onViewDetails={setViewTransaction}
                            onDuplicate={(transaction) => void duplicateTransaction(transaction)}
                            actionsDisabled={isDuplicating}
                        />
                    </section>
                </div>

                {!isLoading && totalTransactions > 0 ? (
                    <div className="mt-4 flex flex-col items-center gap-3 border-t border-light-10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <PaginationSelect totalItems={totalTransactions} numberOfElements={numberOfElements} />
                        <Pagination totalPages={totalPages} />
                    </div>
                ) : null}

                <NewTransactionModal
                    isModalOpen={Boolean(viewTransaction)}
                    setIsModalOpen={(open) => {
                        if (!open) {
                            setViewTransaction(null);
                        }
                    }}
                    mode="view"
                    transaction={viewTransaction}
                />
            </main>
        </div>
    );
};
