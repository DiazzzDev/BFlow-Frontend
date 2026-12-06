import {
    Copy,
    Wallet,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { HISTORY_TRANSACTION_TYPE_CONFIG } from "../utils/transactionTypeConfig";

import type { Transaction } from "@/modules/app/interfaces/Transaction";
import { formatCurrency } from "@/utils/formatters/formatCurrency";
import { getTransactionAmountClassName } from "@/utils/getTransactionAmountClassName";

interface HistoryTransactionCardProps {
    transaction: Transaction;
    onViewDetails: (transaction: Transaction) => void;
    onDuplicate: (transaction: Transaction) => void;
    actionsDisabled?: boolean;
}

const formatHistoryAmount = (
    type: Transaction["type"],
    amount: number,
    currency = "USD",
) => {
    const formatted = formatCurrency(Math.abs(amount), currency);

    if (type === "INCOME") {
        return `+${formatted}`;
    }

    if (type === "EXPENSE") {
        return `-${formatted}`;
    }

    return formatted;
};

export const HistoryTransactionCard = ({
    transaction,
    onViewDetails,
    onDuplicate,
    actionsDisabled = false,
}: HistoryTransactionCardProps) => {
    const { t } = useTranslation();
    const sourceLabel = transaction.source.toLowerCase() === "recurring" ? t("history.recurring") : t("history.manual");
    const typeStyle = HISTORY_TRANSACTION_TYPE_CONFIG[transaction.type];
    const TypeIcon = typeStyle.icon;

    return (
        <article className="flex min-w-0 items-stretch gap-2 rounded-2xl border border-light-10 bg-surface px-3 py-3 transition-colors hover:border-light-25 hover:bg-surface-hard/70 sm:gap-3 sm:px-5 sm:py-4">
            <button type="button" onClick={() => onViewDetails(transaction)} className="min-w-0 flex-1 cursor-pointer rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-75">
                <div className="min-w-0">
                    <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <h3 className="truncate text-base font-semibold text-light">
                                    {transaction.title}
                                </h3>
                            </div>

                            <p className="mt-1 truncate text-sm text-helper">
                                {[transaction.categoryName, transaction.description].filter(Boolean).join(" · ")}
                            </p>
                        </div>

                        <p
                            className={`shrink-0 text-base font-semibold tabular-nums ${getTransactionAmountClassName(
                                transaction.type,
                                transaction.amount,
                            )}`}
                        >
                            {formatHistoryAmount(transaction.type, transaction.amount)}
                        </p>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide ${typeStyle.className}`}
                            >
                                <TypeIcon className="h-3 w-3" />
                                {t(`history.${transaction.type === "INCOME" ? "income" : transaction.type === "EXPENSE" ? "expense" : "transfer"}`)}
                            </span>

                            {transaction.walletName ? (
                                <span className="inline-flex max-w-full items-center gap-1 rounded-md border border-light-10 bg-light-5 px-2 py-0.5 text-[11px] font-medium text-light">
                                    <Wallet className="h-3 w-3 shrink-0 text-helper" />
                                    <span className="truncate">{transaction.walletName}</span>
                                </span>
                            ) : null}

                            {sourceLabel ? (
                                <span className="rounded-full border border-light-10 px-2 py-0.5 text-[11px] text-helper">
                                    {sourceLabel}
                                </span>
                            ) : null}

                            {transaction.counterpartWalletName ? (
                                <span className="truncate text-xs text-helper">
                                    → {transaction.counterpartWalletName}
                                </span>
                            ) : null}

                            {transaction.status ? (
                                <span className="rounded-full border border-light-10 px-2 py-0.5 text-[11px] uppercase text-helper">
                                    {transaction.status}
                                </span>
                            ) : null}
                    </div>
                </div>
            </button>
            <button
                type="button"
                disabled={actionsDisabled}
                onClick={() => onDuplicate(transaction)}
                title={t("history.duplicate")}
                aria-label={t("history.duplicateTransaction")}
                className="group/action relative my-auto shrink-0 cursor-pointer rounded-lg border border-light-10 p-2 text-helper transition-colors hover:border-light-25 hover:bg-light-5 hover:text-light disabled:cursor-not-allowed disabled:opacity-50"
            >
                <Copy className="h-4 w-4" />
                <span className="pointer-events-none absolute bottom-full right-0 mb-1.5 whitespace-nowrap rounded-md bg-surface-hard px-2 py-1 text-[11px] font-medium text-light opacity-0 shadow-sm transition-opacity group-hover/action:opacity-100">
                    {t("history.duplicate")}
                </span>
            </button>
        </article>
    );
};
