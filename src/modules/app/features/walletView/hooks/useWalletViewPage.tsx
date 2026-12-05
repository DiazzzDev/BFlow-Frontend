import { useEffect } from "react";

import {
    isDetailTab,
    isManagementTab,
    resolveWalletViewTab,
    TAB_TO_TYPE,
    type DetailTab,
    walletAllowsTransfers,
} from "../utils/tabs/walletViewTabs";

import { useGetOverview } from "./useGetOverview";
import { useGetTransactions } from "./useGetTransactions";
import { useGetWallet } from "./useGetWallet";
import { useGetWalletDetails } from "./useGetWalletDetails";
import { useGetWalletRecurring } from "./useGetWalletRecurring";

import { useDebounce } from "@/hooks/useDebounce";
import { usePaginationParams } from "@/hooks/usePaginationParams";
import { useUpdateSearchParams } from "@/hooks/useUpdateSearchParams";

export const useWalletViewPage = (walletId: string) => {
    // URL filters + pagination (query is debounced before hitting the API)
    const { params, updateSearchParams } = useUpdateSearchParams();
    const query = params.get("query") || "";
    const debouncedQuery = useDebounce(query, 500);
    const tabParam = params.get("tab");
    const requestedTab: DetailTab = isDetailTab(tabParam) ? tabParam : "overview";
    const { apiPage, limit } = usePaginationParams();

    // Wallet entity + sidebar stats (/info)
    const { data: walletDetailsResponse, isLoading: isWalletDetailsLoading } =
        useGetWalletDetails(walletId);
    const { data: walletResponse, isLoading: isWalletLoading } =
        useGetWallet(walletId);

    const wallet = walletResponse?.data;
    const memberCount = wallet?.memberCount ?? 1;
    const recurringQuery = useGetWalletRecurring(walletId);
    const recurring = Array.isArray(recurringQuery.data) ? recurringQuery.data : [];

    // Drop ?tab=transfers from the URL when the wallet is shared
    useEffect(() => {
        if (isWalletLoading) {
            return;
        }
        if (requestedTab !== "transfers") {
            return;
        }
        if (walletAllowsTransfers(memberCount)) {
            return;
        }
        updateSearchParams({ tab: null }, { resetPage: true });
    }, [isWalletLoading, requestedTab, memberCount, updateSearchParams]);

    // While the wallet is loading, do not honor transfers (avoids a shared-wallet flash)
    const activeTab =
        requestedTab === "transfers" && isWalletLoading
            ? "overview"
            : resolveWalletViewTab(requestedTab, memberCount);

    // Transaction list type for income/expense/transfer tabs; null on overview/management
    const transactionType =
        isManagementTab(activeTab) || activeTab === "overview"
            ? null
            : TAB_TO_TYPE[activeTab];

    // Overview list (all types) vs filtered list by tab type
    const overviewQuery = useGetOverview(
        walletId,
        debouncedQuery,
        activeTab === "overview",
        apiPage,
        limit,
    );
    const transactionsQuery = useGetTransactions(
        walletId,
        transactionType,
        debouncedQuery,
        apiPage,
        limit,
    );

    // Which list feeds the transactions panel for the current tab
    const activeList =
        activeTab === "overview"
            ? overviewQuery
            : isManagementTab(activeTab)
                ? null
                : transactionsQuery;

    // Derived page / sidebar data
    const walletDetails = walletDetailsResponse?.data;
    const transactions = activeList?.data?.data.content ?? [];
    const totalTransactions = activeList?.data?.data.totalElements ?? 0;
    const totalPages = activeList?.data?.data.totalPages ?? 0;
    const numberOfElements =
        activeList?.data?.data.numberOfElements ?? transactions.length;
    const isLoadingList = activeList?.isLoading ?? false;
    const isNotFound = !isWalletLoading && !!walletId && !wallet;

    // Persist tab in the URL (`overview` omits the param)
    const setTab = (tab: DetailTab) => {
        updateSearchParams(
            {
                tab: tab === "overview" ? null : tab,
            },
            { resetPage: true },
        );
    };

    return {
        query,
        activeTab,
        transactionType,
        setTab,
        wallet,
        memberCount,
        isWalletLoading,
        isNotFound,
        transactions,
        totalTransactions,
        totalPages,
        numberOfElements,
        isLoadingList,
        recurring,
        isLoadingRecurring: recurringQuery.isLoading,
        sidebar: {
            walletId,
            isOwner: wallet?.role?.toUpperCase() === "OWNER",
            lastActivity: walletDetails?.lastActivity ?? "—",
            highestExpense: walletDetails?.highestExpense ?? "—",
            transactionsCount: walletDetails?.transactions ?? 0,
            initialValue: walletDetails?.initialValue ?? 0,
            currency: wallet?.currency ?? "USD",
            // The recurrence endpoint is canonical and includes inactive records too.
            // It also gives every item a stable id, unlike the summary endpoint.
            upcoming: recurring.map((item) => ({
                id: item.id,
                title: item.title,
                amount: item.amount,
                type: item.type,
                nextExecutionDate: item.nextExecutionDate,
                active: item.active,
            })),
            recurring,
            isLoading: isWalletDetailsLoading,
        },
    };
};
