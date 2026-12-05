import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteWallet, patchWallet, postWallet, setDefaultWallet, setWalletOpeningBalance } from "../wallets.service";

import type { CreateWalletData, UpdateWalletData } from "@/modules/app/interfaces/Wallet";
import { resolveSession } from "@/auth/services/session.service";
import { useAuthStore } from "@/auth/authStore";

const invalidateWalletQueries = (
    queryClient: ReturnType<typeof useQueryClient>,
    walletId?: string,
) => {
    void queryClient.invalidateQueries({ queryKey: ["wallets"] });
    if (!walletId) {
        return;
    }
    void queryClient.invalidateQueries({ queryKey: ["wallet", walletId] });
    void queryClient.invalidateQueries({ queryKey: ["walletDetails", walletId] });
    void queryClient.invalidateQueries({ queryKey: ["wallet-overview", walletId] });
    void queryClient.invalidateQueries({ queryKey: ["wallet-transactions", walletId] });
};

export const useMutateWallets = () => {
    const queryClient = useQueryClient();

    const createWallet = useMutation({
        mutationFn: (walletData: CreateWalletData) => postWallet(walletData),
        onSuccess: () => {
            invalidateWalletQueries(queryClient);
        },
    });

    const updateWallet = useMutation({
        mutationFn: ({
            id,
            data,
        }: {
            id: string;
            data: UpdateWalletData;
        }) => patchWallet(id, data),
        onSuccess: (_data, variables) => {
            invalidateWalletQueries(queryClient, variables.id);
        },
    });

    const updateOpeningBalance = useMutation({
        mutationFn: ({ id, amount }: { id: string; amount: number }) =>
            setWalletOpeningBalance(id, amount),
        onSuccess: (_data, variables) => {
            invalidateWalletQueries(queryClient, variables.id);
            void queryClient.invalidateQueries({ queryKey: ["wallet"] });
        },
    });

    const removeWallet = useMutation({
        mutationFn: (id: string) => deleteWallet(id),
        onSuccess: (_data, id) => {
            invalidateWalletQueries(queryClient, id);
        },
    });

    const makeDefaultWallet = useMutation({
        mutationFn: (id: string) => setDefaultWallet(id),
        onSuccess: async () => {
            try {
                const user = await resolveSession();
                if (user) { useAuthStore.getState().setSession(user); }
            } catch {
                // The default was saved by the backend; query invalidation still refreshes the dashboard cards.
            }
            await queryClient.invalidateQueries({ queryKey: ["wallets"] });
            await queryClient.invalidateQueries({ queryKey: ["wallet"] });
        },
    });

    return {
        createWallet,
        updateWallet,
        updateOpeningBalance,
        removeWallet,
        makeDefaultWallet,
    };
};
