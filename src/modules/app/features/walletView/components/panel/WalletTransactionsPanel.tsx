import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { useDuplicateTransaction } from "../../../wallets/hooks/useDuplicateTransaction";
import { TransactionsTable } from "../TransactionsTable";

import { Button } from "@/components/controls/Button";
import type { Transaction } from "@/modules/app/interfaces/Transaction";

interface WalletTransactionsPanelProps {
    query: string;
    sort?: string;
    transactions: Transaction[];
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
    isFetchingNextPage: boolean;
    hasNextPage: boolean;
    fetchNextPage?: () => Promise<unknown>;
    currency?: string;
    showCategory?: boolean;
    showRegisteredBy?: boolean;
    onEditTransaction: (transaction: Transaction) => void;
    onDeleteTransaction: (transaction: Transaction) => void;
}

export const WalletTransactionsPanel = ({
    query,
    sort = "date,desc",
    transactions,
    isLoading,
    isError,
    onRetry,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    currency,
    showCategory = true,
    showRegisteredBy = true,
    onEditTransaction,
    onDeleteTransaction,
}: WalletTransactionsPanelProps) => {
    const { t } = useTranslation();
    const { duplicateTransaction, isPending: isDuplicating } = useDuplicateTransaction();
    const sentinelRef = useRef<HTMLDivElement>(null);
    const fetchLockRef = useRef(false);

    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || !fetchNextPage) {return;}

        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting || !hasNextPage || isFetchingNextPage || fetchLockRef.current) {return;}
            fetchLockRef.current = true;
            void fetchNextPage().finally(() => { fetchLockRef.current = false; });
        }, { rootMargin: "160px 0px" });

        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

    return (
        <div className="min-w-0">
            {isError && transactions.length > 0 && (
                <div role="alert" className="mb-3 flex flex-col gap-3 rounded-xl border border-danger/25 bg-danger/5 p-3 text-sm text-light sm:flex-row sm:items-center sm:justify-between">
                    <p>{t("common.loadError")}</p>
                    <Button type="button" variant="outline" text={t("common.retry")} onClick={onRetry} className="w-full sm:w-auto" />
                </div>
            )}
            <TransactionsTable
                transactions={transactions}
                isLoading={isLoading}
                isError={isError}
                onRetry={onRetry}
                isLoadingMore={isFetchingNextPage}
                query={query}
                sort={sort}
                currency={currency}
                showCategory={showCategory}
                showRegisteredBy={showRegisteredBy}
                onEdit={onEditTransaction}
                onDelete={onDeleteTransaction}
                onDuplicate={(transaction) => { void duplicateTransaction(transaction); }}
                actionsDisabled={isDuplicating}
            />
            <div ref={sentinelRef} aria-hidden="true" className="h-px w-full" />
            {!isLoading && !hasNextPage && transactions.length > 0 && (
                <p className="py-5 text-center text-xs text-helper">{t("walletView.noMoreTransactions")}</p>
            )}
        </div>
    );
};
