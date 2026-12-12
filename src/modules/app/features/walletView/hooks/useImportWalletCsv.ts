import { useMutation, useQueryClient } from "@tanstack/react-query";

import { importWalletTransactionsCsv } from "../walletView.service";
import { invalidateFinancialQueries } from "@/utils/query/invalidateFinancialQueries";

export const useImportWalletCsv = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ walletId, file }: { walletId: string; file: File }) =>
            importWalletTransactionsCsv(walletId, file),
        onSuccess: async (_response, { walletId }) => {
            await invalidateFinancialQueries(queryClient, [walletId]);
        },
    });
};
