import type { Transaction, TransactionType } from "@/modules/app/interfaces/Transaction";
import { apiRequest, type PaginatedListResponse } from "@/utils/api";
import { config } from "@/config/config";

const transactionsUrl = `${config.API_BASE_URL}/api/v1/transactions`;

const defaultApiOptions: RequestInit = {
    headers: { "Content-Type": "application/json" },
};

export interface GetHistoryParams {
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
}

export const getHistory = async ({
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
    page = 0,
    size = 20,
}: GetHistoryParams = {}) => {
    const params = new URLSearchParams({
        page: String(page),
        size: String(size),
    });

    if (query?.trim()) {
        params.set("query", query.trim());
    }

    if (type) {
        params.set("type", type);
    }

    if (dateFrom) {
        params.set("dateFrom", dateFrom);
    }
    if (dateTo) {
        params.set("dateTo", dateTo);
    }
    if (dateFromInstant) {
        params.set("dateFromInstant", dateFromInstant);
    }
    if (dateToExclusiveInstant) {
        params.set("dateToExclusiveInstant", dateToExclusiveInstant);
    }
    if (filterWalletId) {
        params.set("filterWalletId", filterWalletId);
    }
    categoryIds?.forEach((categoryId) => params.append("categoryIds", categoryId));
    if (minimumAmount) {
        params.set("minimumAmount", minimumAmount);
    }
    if (maximumAmount) {
        params.set("maximumAmount", maximumAmount);
    }

    return await apiRequest<PaginatedListResponse<Transaction>>(
        `${transactionsUrl}?${params.toString()}`,
        { ...defaultApiOptions, method: "GET" },
        "Error al obtener el historial",
    );
};
