import { useQuery } from "@tanstack/react-query";

import { getHistory } from "../history.service";

import type { TransactionType } from "@/modules/app/interfaces/Transaction";
import { useAuthStore } from "@/auth/authStore";

interface UseGetHistoryParams {
    query?: string;
    type?: TransactionType | null;
    dateFrom?: string | null;
    dateTo?: string | null;
    dateFromInstant?: string | null;
    dateToExclusiveInstant?: string | null;
    filterWalletId?: string | null;
    categoryIds?: string[];
    minimumAmount?: string | null;
    maximumAmount?: string | null;
    page?: number;
    size?: number;
    preview?: boolean;
}

export const useGetHistory = ({
    query = "",
    type = null,
    dateFrom = null,
    dateTo = null,
    dateFromInstant = null,
    dateToExclusiveInstant = null,
    filterWalletId = null,
    categoryIds = [],
    minimumAmount = null,
    maximumAmount = null,
    page = 0,
    size,
    preview = false,
}: UseGetHistoryParams = {}) => {
    const user = useAuthStore((state) => state.user);
    const effectiveSize = size ?? (preview ? 8 : 20);

    return useQuery({
        queryKey: preview
            ? ["history", "preview", effectiveSize]
            : ["history", query, type, dateFrom, dateTo, dateFromInstant, dateToExclusiveInstant, filterWalletId, categoryIds, minimumAmount, maximumAmount, page, effectiveSize],
        queryFn: () =>
            getHistory({
                query,
                type,
                dateFrom,
                dateTo,
                dateFromInstant,
                dateToExclusiveInstant,
                filterWalletId,
                categoryIds,
                minimumAmount,
                maximumAmount,
                page,
                size: effectiveSize,
            }),
        enabled: !!user,
        staleTime: 1000 * 60 * 5,
    });
};
