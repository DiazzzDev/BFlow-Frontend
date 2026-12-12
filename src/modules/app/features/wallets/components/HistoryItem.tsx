import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { MoreVertical } from "lucide-react";
import { useTranslation } from "react-i18next";

import { HISTORY_TRANSACTION_TYPE_CONFIG } from "../../history/utils/transactionTypeConfig";

import type { Transaction } from "@/modules/app/interfaces/Transaction";
import { formatCurrency } from "@/utils/formatters/formatCurrency";
import { formatWalletDate } from "@/utils/formatters/formatWalletDate";
import { getTransactionAmountClassName } from "@/utils/getTransactionAmountClassName";

interface HistoryItemProps {
    transaction: Transaction;
    onViewDetails: (transaction: Transaction) => void;
    onDuplicate: (transaction: Transaction) => void;
    actionsDisabled?: boolean;
    isLast?: boolean;
}

export const HistoryItem = ({
    transaction,
    onViewDetails,
    onDuplicate,
    actionsDisabled = false,
    isLast = false,
}: HistoryItemProps) => {
    const { t } = useTranslation();
    const typeLabel = transaction.type === "INCOME"
        ? "income"
        : transaction.type === "EXPENSE"
            ? "expense"
            : "transfer";
    const typeStyle = HISTORY_TRANSACTION_TYPE_CONFIG[transaction.type];

    return (
        <li
            className={`flex min-w-0 items-center gap-2 py-3 transition-colors hover:bg-light-5 sm:gap-3 sm:py-4 ${
                isLast ? "" : "border-b border-light-10"
            }`}
        >
            <button
                type="button"
                onClick={() => onViewDetails(transaction)}
                aria-label={`${t("wallets.viewDetails")}: ${transaction.title}`}
                className="flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-75"
            >
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-light">
                        {transaction.title}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-helper">
                        {[transaction.categoryName, transaction.walletName].filter(Boolean).join(" · ")}
                    </span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${typeStyle.className}`}>
                            {t(`history.${typeLabel}`)}
                        </span>
                        <span className="truncate text-[11px] text-label">
                            {formatWalletDate(transaction.date) || "—"}
                        </span>
                    </span>
                </span>
                <span className={`shrink-0 text-sm font-semibold tabular-nums ${getTransactionAmountClassName(transaction.type, transaction.amount)}`}>
                    {formatCurrency(transaction.amount)}
                </span>
            </button>

            <Menu as="div" className="relative shrink-0">
                <MenuButton
                    type="button"
                    disabled={actionsDisabled}
                    aria-label={t("wallets.transactionActions")}
                    className="cursor-pointer rounded-lg p-1.5 text-helper transition-colors hover:bg-light-5 hover:text-light disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <MoreVertical className="h-4 w-4" />
                </MenuButton>
                <MenuItems
                    anchor="bottom end"
                    className="z-50 w-44 rounded-xl border border-light-10 bg-surface p-1 shadow-custom focus:outline-none"
                >
                    <MenuItem>
                        {({ focus }) => (
                            <button
                                type="button"
                                onClick={() => onViewDetails(transaction)}
                                className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-light ${focus ? "bg-light-5" : ""}`}
                            >
                                {t("wallets.viewDetails")}
                            </button>
                        )}
                    </MenuItem>
                    <MenuItem>
                        {({ focus }) => (
                            <button
                                type="button"
                                onClick={() => onDuplicate(transaction)}
                                className={`w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-light ${focus ? "bg-light-5" : ""}`}
                            >
                                {t("wallets.duplicate")}
                            </button>
                        )}
                    </MenuItem>
                </MenuItems>
            </Menu>
        </li>
    );
};
