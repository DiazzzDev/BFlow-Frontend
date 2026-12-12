import { useInfiniteQuery } from "@tanstack/react-query";

import { getWalletTransactions } from "../walletView.service";

import type { TransactionType } from "@/modules/app/interfaces/Transaction";
import { useAuthStore } from "@/auth/authStore";

export const useGetTransactions = (
    walletId: string,
    type: TransactionType | null,
    query = "",
    sort = "date,desc",
    size = 10,
) => {
    const user = useAuthStore((state) => state.user);

    return useInfiniteQuery({
        queryKey: ["wallet-transactions", walletId, type, query, sort, size],
        queryFn: ({ pageParam }) =>
            getWalletTransactions(walletId, {
                type: type!,
                query,
                sort,
                page: pageParam,
                size,
            }),
        initialPageParam: 0,
        getNextPageParam: (lastPage) => {
            const nextPage = lastPage.data.pageable.pageNumber + 1;
            return nextPage < lastPage.data.totalPages ? nextPage : undefined;
        },
        enabled: !!user && !!walletId && !!type,
        staleTime: 1000 * 60 * 5,
    });
};
