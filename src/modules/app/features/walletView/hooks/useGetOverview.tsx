import { useInfiniteQuery } from "@tanstack/react-query";

import { getWalletTransactions } from "../walletView.service";

import { useAuthStore } from "@/auth/authStore";

export const useGetOverview = (
    walletId: string,
    query = "",
    enabled = true,
    sort = "date,desc",
    size = 10,
) => {
    const user = useAuthStore((state) => state.user);
    return useInfiniteQuery({
        queryKey: ["wallet-overview", walletId, query, sort, size],
        queryFn: ({ pageParam }) => getWalletTransactions(walletId, { query, sort, page: pageParam, size }),
        initialPageParam: 0,
        getNextPageParam: (lastPage) => {
            const nextPage = lastPage.data.pageable.pageNumber + 1;
            return nextPage < lastPage.data.totalPages ? nextPage : undefined;
        },
        enabled: !!user && !!walletId && enabled,
        staleTime: 1000 * 60 * 5,
    });
};
