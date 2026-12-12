import type { WalletDetails } from "./interfaces/WalletDetails";
import type { WalletMember } from "./interfaces/WalletMember";

import type { Wallet } from "@/modules/app/interfaces/Wallet";
import type { Transaction, TransactionType } from "@/modules/app/interfaces/Transaction";
import {
    apiRequest,
    type ApiResponse,
    type PaginatedListResponse,
} from "@/utils/api";
import { config } from "@/config/config";

const walletsUrl = `${config.API_BASE_URL}/api/v1/wallets`;
const csvImportUrl = `${config.API_BASE_URL}/api/v1/import/csv`;

export interface CsvImportSummary {
    totalRows: number;
    successCount: number;
    failureCount: number;
    results: Array<{
        row: number;
        success: boolean;
        type: string | null;
        transactionId: string | null;
        message: string | null;
    }>;
}

export const importWalletTransactionsCsv = async (walletId: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    // The wallet is selected in the app, so CSV files do not need a wallet column.
    formData.append("walletId", walletId);

    return await apiRequest<ApiResponse<CsvImportSummary>>(
        csvImportUrl,
        { method: "POST", body: formData },
        "No se pudo importar el archivo CSV",
    );
};

const defaultApiOptions: RequestInit = {
    headers: { "Content-Type": "application/json" },
};

// --- /api/v1/wallets ---

export const getWalletById = async (walletId: string) => {
    return await apiRequest<ApiResponse<Wallet>>(
        `${walletsUrl}/${walletId}`,
        { ...defaultApiOptions, method: "GET" },
        "Error al obtener la billetera",
    );
};

export const getWalletMembers = async (walletId: string) => {
    return await apiRequest<ApiResponse<WalletMember[]>>(
        `${walletsUrl}/${walletId}/members`,
        { ...defaultApiOptions, method: "GET" },
        "Error al obtener los miembros de la billetera",
    );
};

export const removeWalletMember = async (walletId: string, memberId: string) => {
    return await apiRequest<ApiResponse<string>>(
        `${walletsUrl}/${walletId}/members/${memberId}`,
        { ...defaultApiOptions, method: "DELETE" },
        "Error al eliminar el miembro",
    );
};

export const getWalletDetails = async (walletId: string) => {
    return await apiRequest<ApiResponse<WalletDetails>>(
        `${walletsUrl}/${walletId}/info`,
        { ...defaultApiOptions, method: "GET" },
        "Error al obtener los detalles de la billetera",
    );
};

// Paginated wallet transactions; pass `type` to filter INCOME/EXPENSE
export const getWalletTransactions = async (
    walletId: string,
    {
        type,
        query,
        sort = "date,desc",
        page = 0,
        size = 5,
    }: {
        type?: TransactionType;
        query?: string;
        sort?: string;
        page?: number;
        size?: number;
    } = {},
) => {
    const params = new URLSearchParams({
        page: String(page),
        size: String(size),
    });

    if (type) {
        params.set("type", type);
    }

    if (query?.trim()) {
        params.set("query", query.trim());
    }
    if (sort) {
        params.set("sort", sort);
    }

    return await apiRequest<PaginatedListResponse<Transaction>>(
        `${walletsUrl}/${walletId}/transactions?${params.toString()}`,
        { ...defaultApiOptions, method: "GET" },
        "Error al obtener las transacciones",
    );
};

export const getAllWalletTransactions = async (walletId: string) => {
    const pageSize = 100;
    const first = await getWalletTransactions(walletId, { page: 0, size: pageSize });
    const transactions = [...first.data.content];
    for (let page = 1; page < first.data.totalPages; page += 1) {
        const response = await getWalletTransactions(walletId, { page, size: pageSize });
        transactions.push(...response.data.content);
    }
    return transactions;
};
