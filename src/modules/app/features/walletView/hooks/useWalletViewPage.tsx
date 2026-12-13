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
import { useUpdateSearchParams } from "@/hooks/useUpdateSearchParams";

export const useWalletViewPage = (walletId: string) => {
    // URL filters + pagination (query is debounced before hitting the API)
    const { params, updateSearchParams } = useUpdateSearchParams();
    const query = params.get("query") || "";
    const debouncedQuery = useDebounce(query, 300);
    const sort = params.get("sort") || "date,desc";
    const tabParam = params.get("tab");
    const requestedTab: DetailTab = isDetailTab(tabParam) ? tabParam : "overview";

    // Wallet entity + sidebar stats (/info)
    const { data: walletDetailsResponse, isLoading: isWalletDetailsLoading } =
        useGetWalletDetails(walletId);
    const {
        data: walletResponse,
        isLoading: isWalletLoading,
        isError: isWalletError,
        refetch: retryWallet,
    } =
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
        sort,
    );
    const transactionsQuery = useGetTransactions(
        walletId,
        transactionType,
        debouncedQuery,
        sort,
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
    const transactionPages = activeList?.data?.pages ?? [];
    const transactions = transactionPages.flatMap((page) => page.data.content);
    const lastPage = transactionPages[transactionPages.length - 1];
    const totalTransactions = lastPage?.data.totalElements ?? 0;
    const isLoadingList = activeList?.isLoading ?? false;
    const isListError = activeList?.isError ?? false;
    const isFetchingNextPage = activeList?.isFetchingNextPage ?? false;
    const hasNextPage = activeList?.hasNextPage ?? false;
    const fetchNextPage = activeList?.fetchNextPage;
    const retryList = activeList?.refetch;
    const isNotFound = !isWalletLoading && !isWalletError && !!walletId && !wallet;

    // Persist tab in the URL (`overview` omits the param)
    const setTab = (tab: DetailTab) => {
        updateSearchParams(
            {
                tab: tab === "overview" ? null : tab,
            },
            { resetPage: true },
        );
    };

    const setSort = (value: string) => {
        updateSearchParams({ sort: value }, { resetPage: true });
    };

    return {
        query,
        sort,
        setSort,
        activeTab,
        transactionType,
        setTab,
        wallet,
        memberCount,
        isWalletLoading,
        isWalletError,
        retryWallet,
        isNotFound,
        transactions,
        totalTransactions,
        isLoadingList,
        isListError,
        isFetchingNextPage,
        hasNextPage,
        fetchNextPage,
        retryList,
        recurring,
        isLoadingRecurring: recurringQuery.isLoading,
        sidebar: {
            lastActivity: walletDetails?.lastActivity ?? "—",
            highestExpense: walletDetails?.highestExpense ?? "—",
            highestExpenseAmount: walletDetails?.highestExpenseAmount ?? null,
            expensesThisMonth: walletDetails?.expensesThisMonth,
            transactionsCount: walletDetails?.transactions ?? 0,
            currency: wallet?.currency ?? "USD",
            // Keep active records so the sidebar can separate overdue and future dates.
            upcoming: recurring.filter((item) => item.active).map((item) => ({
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
