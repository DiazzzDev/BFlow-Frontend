import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { Check, ChevronDown, Copy, FileUp, Mail, MoreVertical, Repeat2, Receipt, Trash2, Zap } from "lucide-react";
import { useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { displayAmount, hasCategory } from "../utils/transactionDisplay";
import { groupTransactionsByDay, formatHistoryDayLabel } from "../../history/utils/groupTransactionsByDay";

import type { Transaction } from "@/modules/app/interfaces/Transaction";
import { CustomEmptyState } from "@/components/custom/CustomEmptyState";
import { SkeletonText } from "@/components/loaders/SkeletonText";
import { CategoryIcon } from "@/components/icons/CategoryIcon";
import { formatCurrency } from "@/utils/formatters/formatCurrency";
import { getTransactionAmountClassName } from "@/utils/getTransactionAmountClassName";
import { useGetCategories } from "@/modules/app/features/settings/hooks/useGetCategories";
import { usePutExpense } from "@/modules/app/components/newTransaction/hooks/useMutateExpenses";
import { usePutIncome } from "@/modules/app/components/newTransaction/hooks/useMutateIncomes";
import { getApiErrorMessage } from "@/utils/api/apiMessage";

interface TransactionsTableProps {
    transactions: Transaction[];
    isLoading: boolean;
    isError?: boolean;
    onRetry?: () => void;
    isLoadingMore?: boolean;
    query: string;
    sort?: string;
    currency?: string;
    showCategory?: boolean;
    showRegisteredBy?: boolean;
    onEdit?: (transaction: Transaction) => void;
    onDelete?: (transaction: Transaction) => void;
    onDuplicate?: (transaction: Transaction) => void;
    actionsDisabled?: boolean;
}

const TransactionActionsMenu = ({
    transaction,
    actionsDisabled,
    onDelete,
    onDuplicate,
}: {
    transaction: Transaction;
    actionsDisabled: boolean;
    onDelete?: (transaction: Transaction) => void;
    onDuplicate?: (transaction: Transaction) => void;
}) => {
    const { t } = useTranslation();

    return (
        <Menu as="div" className="relative">
            <MenuButton
                type="button"
                disabled={actionsDisabled}
                aria-label={t("transactions.actions")}
                className="cursor-pointer rounded-lg p-1.5 text-helper opacity-0 transition-[background-color,color,opacity] hover:bg-light-5 hover:text-light group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 [@media(hover:none)]:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
                <MoreVertical className="h-4 w-4" />
            </MenuButton>
            <MenuItems anchor="bottom end" className="z-50 w-44 rounded-xl border border-light-10 bg-surface p-1 shadow-custom focus:outline-none">
                {onDuplicate && (
                    <MenuItem>
                        {({ focus }) => (
                            <button type="button" onClick={() => onDuplicate(transaction)} className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-light ${focus ? "bg-light-5" : ""}`}>
                                <Copy className="h-4 w-4 text-helper" />
                                {t("wallets.duplicate")}
                            </button>
                        )}
                    </MenuItem>
                )}
                {onDelete && transaction.type !== "TRANSFER" && (
                    <MenuItem>
                        {({ focus }) => (
                            <button type="button" onClick={() => onDelete(transaction)} className={`flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-danger ${focus ? "bg-danger-sweet" : ""}`}>
                                <Trash2 className="h-4 w-4" />
                                {t("transactions.delete")}
                            </button>
                        )}
                    </MenuItem>
                )}
            </MenuItems>
        </Menu>
    );
};

const TransactionSourceIcon = ({ source }: { source: Transaction["source"] }) => {
    const { t } = useTranslation();
    const icons = {
        quick: Zap,
        recurring: Repeat2,
        gmail: Mail,
        receipt: Receipt,
        import: FileUp,
        manual: null,
    } as const;
    const Icon = icons[source];

    if (!Icon) {return null;}

    return (
        <span title={t(`walletView.transactionSource.${source}`)} aria-label={t(`walletView.transactionSource.${source}`)} className="inline-flex shrink-0 text-helper">
            <Icon className="h-3.5 w-3.5" />
        </span>
    );
};

type StringTranslator = (key: string, options?: { defaultValue?: string }) => string;

const getCategoryLabel = (name: string, translate: StringTranslator) => {
    const key = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    return translate(`walletView.categoryNames.${key}`, { defaultValue: name });
};

const getDayNet = (transactions: Transaction[]) =>
    transactions.reduce((sum, transaction) => {
        if (transaction.type === "INCOME") {return sum + Math.abs(transaction.amount);}
        if (transaction.type === "EXPENSE") {return sum - Math.abs(transaction.amount);}
        return sum;
    }, 0);

const TransactionRowsSkeleton = () => (
    <div role="status" aria-label="Cargando transacciones" aria-live="polite" className="py-1">
        {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="grid min-h-[52px] grid-cols-[32px_minmax(0,1fr)_auto_32px] items-center gap-3 border-b border-light-5 px-2 @xl:grid-cols-[32px_minmax(0,1fr)_minmax(100px,180px)_112px_32px]">
                <SkeletonText className="size-8 rounded-full" />
                <SkeletonText className="h-4 w-36" />
                <SkeletonText className="col-start-3 h-4 w-20 justify-self-end @xl:col-start-4 @xl:justify-self-end" />
                <div className="hidden @xl:block" />
            </div>
        ))}
    </div>
);

const EditableCategory = ({
    transaction,
    categoryLabel,
    color,
    categories,
    isSaving,
    onChange,
    className = "",
}: {
    transaction: Transaction;
    categoryLabel: string;
    color: string;
    categories: Array<{ id: string; name: string; type: string; color: string }>;
    isSaving: boolean;
    onChange: (transaction: Transaction, categoryId?: string) => void;
    className?: string;
}) => {
    const { t } = useTranslation();
    const translate = t as unknown as StringTranslator;
    const options = categories.filter((item) => item.type === transaction.type);
    const isUncategorized = !transaction.categoryId;

    return (
        <Menu as="div" className={`relative min-w-0 md:w-full ${className}`}>
            <MenuButton
                type="button"
                disabled={isSaving}
                aria-label={`${t("walletView.editCategory")}: ${categoryLabel}`}
                title={t("walletView.editCategory")}
                className={`group/category flex min-h-7 max-w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-left text-xs transition-[background-color,box-shadow,filter,color] duration-150 hover:brightness-125 hover:ring-1 hover:ring-[color:var(--category-color)] hover:shadow-[0_0_10px_color-mix(in_srgb,var(--category-color)_30%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--category-color)] disabled:cursor-wait md:w-full md:justify-between ${isUncategorized ? "text-helper hover:text-light" : "font-medium"}`}
                style={{
                    "--category-color": color,
                    ...(isUncategorized ? {} : { backgroundColor: `color-mix(in srgb, ${color} 15%, transparent)`, color }),
                } as CSSProperties}
            >
                <span className="truncate">{categoryLabel}</span>
                <ChevronDown className="h-3 w-3 shrink-0 opacity-45 transition-opacity group-hover/category:opacity-100" />
            </MenuButton>
            <MenuItems anchor="bottom start" className="z-50 mt-1 max-h-64 w-56 overflow-y-auto rounded-xl border border-light-10 bg-surface p-1 shadow-custom focus:outline-none">
                <MenuItem>
                    {({ focus }) => (
                        <button type="button" onClick={() => onChange(transaction, undefined)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-helper ${focus ? "bg-light-5" : ""}`}>
                            {t("walletView.noCategory")}
                            {isUncategorized && <Check className="h-4 w-4" />}
                        </button>
                    )}
                </MenuItem>
                {options.map((option) => (
                    <MenuItem key={option.id}>
                        {({ focus }) => (
                            <button type="button" onClick={() => onChange(transaction, option.id)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${focus ? "bg-light-5" : ""}`}>
                                <span className="flex min-w-0 items-center gap-2">
                                    <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />
                                    <span className="truncate text-light">{getCategoryLabel(option.name, translate)}</span>
                                </span>
                                {transaction.categoryId === option.id && <Check className="h-4 w-4 text-light" />}
                            </button>
                        )}
                    </MenuItem>
                ))}
            </MenuItems>
        </Menu>
    );
};

export const TransactionsTable = ({
    transactions,
    isLoading,
    isError = false,
    onRetry,
    isLoadingMore = false,
    query,
    sort = "date,desc",
    currency = "USD",
    showCategory = true,
    onEdit,
    onDelete,
    onDuplicate,
    actionsDisabled = false,
}: TransactionsTableProps) => {
    const { t } = useTranslation();
    const translate = t as unknown as StringTranslator;
    const groups = groupTransactionsByDay(transactions, sort.endsWith(",asc") ? "asc" : "desc");
    const { data: categoryResponse } = useGetCategories();
    const categories = categoryResponse?.data ?? [];
    const updateExpense = usePutExpense();
    const updateIncome = usePutIncome();
    const [updatingCategoryId, setUpdatingCategoryId] = useState<string | null>(null);
    const updateCategory = async (transaction: Transaction, categoryId?: string) => {
        if ((transaction.categoryId ?? undefined) === categoryId) {return;}
        setUpdatingCategoryId(transaction.id);
        const payload = {
            title: transaction.title,
            description: transaction.description ?? undefined,
            amount: Math.abs(transaction.amount),
            date: transaction.date,
            walletId: transaction.walletId,
            source: transaction.source,
            ...(categoryId ? { categoryId } : {}),
        };
        try {
            if (transaction.type === "INCOME") {await updateIncome.mutateAsync({ id: transaction.id, data: payload });}
            else {await updateExpense.mutateAsync({ id: transaction.id, data: payload });}
            toast.success(t("walletView.categoryUpdated"));
        } catch (error) {
            toast.error(getApiErrorMessage(error, t("common.operationError")));
        } finally {
            setUpdatingCategoryId(null);
        }
    };

    if (isLoading) {return <TransactionRowsSkeleton />;}

    if (isError && transactions.length === 0) {
        return (
            <div role="alert" className="py-8">
                <CustomEmptyState
                    title={t("common.loadError")}
                    description={t("common.connectionHint")}
                    Icon={Receipt}
                    buttonText={t("common.retry")}
                    onButtonClick={onRetry}
                />
            </div>
        );
    }

    if (transactions.length === 0) {
        return (
            <div className="py-8">
                <CustomEmptyState
                    title={query.trim() ? t("walletView.searchResults") : t("transactions.noTransactions")}
                    description={query.trim() ? t("walletView.searchHint") : t("transactions.walletEmptyHint")}
                    Icon={Receipt}
                />
            </div>
        );
    }

    return (
        <div className="min-w-0">
            {groups.map((group) => {
                const dayNet = getDayNet(group.transactions);

                return (
                    <section key={group.dayKey} className="mb-5">
                    <h2 className="flex items-center justify-between gap-3 border-b border-light-10 px-1 py-2 text-sm font-semibold text-light">
                        <span>{formatHistoryDayLabel(group.date)}</span>
                        <span className={`shrink-0 tabular-nums ${dayNet < 0 ? "text-danger" : dayNet > 0 ? "text-info" : "text-helper"}`}>
                            {`${dayNet > 0 ? "+" : dayNet < 0 ? "−" : ""}${formatCurrency(Math.abs(dayNet), currency)}`}
                        </span>
                    </h2>
                    <ul className="flex flex-col">
                        {group.transactions.map((transaction) => {
                            const amount = displayAmount(transaction);
                            const title = transaction.title.trim().toLowerCase() === "quick expense"
                                    ? translate("walletView.quickExpense")
                                : transaction.title;
                            const category = hasCategory(transaction)
                                ? transaction.categoryName
                                    ? getCategoryLabel(transaction.categoryName, translate)
                                    : translate("walletView.noCategory")
                                : transaction.counterpartWalletName || translate("walletView.transfer");
                            const hasNamedCategory = hasCategory(transaction) && Boolean(transaction.categoryName);
                            const categoryColor = hasNamedCategory ? transaction.categoryColor || "#64748B" : "#64748b";
                            const noCategory = hasCategory(transaction) && !transaction.categoryName;
                            const categoryMark = noCategory ? "?" : transaction.categoryIcon ? null : category.slice(0, 1).toLocaleUpperCase();

                            return (
                                <li key={transaction.id}>
                                <article className="group grid min-h-[52px] grid-cols-[32px_minmax(0,1fr)_auto_32px] items-center gap-x-3 border-b border-light-5 px-2 py-2 transition-colors hover:bg-light-5/50 last:border-b-0 @xl:grid-cols-[32px_minmax(0,1fr)_minmax(100px,180px)_112px_32px]">
                                        <h3 className="col-span-2 row-start-1 m-0 min-w-0 text-base font-normal">
                                            {onEdit ? (
                                                <button
                                                    type="button"
                                                    onClick={() => onEdit(transaction)}
                                                    className="grid min-h-11 w-full grid-cols-[32px_minmax(0,1fr)] items-center gap-x-3 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
                                                >
                                                    <span
                                                        className="flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium"
                                                        style={{ backgroundColor: `color-mix(in srgb, ${categoryColor} 15%, transparent)`, color: categoryColor }}
                                                    >
                                                        {categoryMark ?? <CategoryIcon icon={transaction.categoryIcon} className="size-4" />}
                                                    </span>
                                                    <span className="flex min-w-0 items-center gap-1.5">
                                                        <span className="truncate text-sm font-medium text-light">{title}</span>
                                                        <TransactionSourceIcon source={transaction.source} />
                                                    </span>
                                                </button>
                                            ) : (
                                                <span className="grid min-h-11 w-full grid-cols-[32px_minmax(0,1fr)] items-center gap-x-3 text-left">
                                                    <span
                                                        className="flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-medium"
                                                        style={{ backgroundColor: `color-mix(in srgb, ${categoryColor} 15%, transparent)`, color: categoryColor }}
                                                    >
                                                        {categoryMark ?? <CategoryIcon icon={transaction.categoryIcon} className="size-4" />}
                                                    </span>
                                                    <span className="flex min-w-0 items-center gap-1.5">
                                                        <span className="truncate text-sm font-medium text-light">{title}</span>
                                                        <TransactionSourceIcon source={transaction.source} />
                                                    </span>
                                                </span>
                                            )}
                                        </h3>
                                        {showCategory && transaction.type !== "TRANSFER" ? (
                                            <div className="col-start-2 row-start-2 -mt-1 @xl:hidden">
                                                <EditableCategory
                                                    transaction={transaction}
                                                    categoryLabel={category}
                                                    color={categoryColor}
                                                    categories={categories}
                                                    isSaving={updatingCategoryId === transaction.id}
                                                    onChange={(item, categoryId) => void updateCategory(item, categoryId)}
                                                />
                                            </div>
                                        ) : transaction.type === "TRANSFER" ? <div className="col-start-2 row-start-2 -mt-1 truncate text-xs text-helper @xl:hidden">{category}</div> : null}
                                        <div className="hidden min-w-0 @xl:block">
                                            {showCategory && hasNamedCategory ? (
                                                <EditableCategory transaction={transaction} categoryLabel={category} color={categoryColor} categories={categories} isSaving={updatingCategoryId === transaction.id} onChange={(item, categoryId) => void updateCategory(item, categoryId)} />
                                            ) : showCategory && noCategory ? (
                                                <EditableCategory transaction={transaction} categoryLabel={translate("walletView.noCategory")} color={categoryColor} categories={categories} isSaving={updatingCategoryId === transaction.id} onChange={(item, categoryId) => void updateCategory(item, categoryId)} />
                                            ) : showCategory && transaction.type === "TRANSFER" ? (
                                                <span className="truncate text-xs text-helper">{category}</span>
                                            ) : !showCategory && transaction.counterpartWalletName ? (
                                                <span className="truncate text-xs text-helper">{transaction.counterpartWalletName}</span>
                                            ) : null}
                                        </div>
                                        <p className={`shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums @xl:col-start-4 ${getTransactionAmountClassName(transaction.type, amount)}`}>
                                            {formatCurrency(amount, currency)}
                                        </p>
                                        <div className="col-start-4 row-start-1 shrink-0 @xl:col-start-5">
                                            <TransactionActionsMenu
                                                transaction={transaction}
                                                actionsDisabled={actionsDisabled}
                                                onDelete={onDelete}
                                                onDuplicate={onDuplicate}
                                            />
                                        </div>
                                    </article>
                                </li>
                            );
                        })}
                    </ul>
                    </section>
                );
            })}
            {isLoadingMore && <TransactionRowsSkeleton />}
        </div>
    );
};
