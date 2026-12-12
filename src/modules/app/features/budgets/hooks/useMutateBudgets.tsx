import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteBudget, patchBudget, postBudget } from "../budgets.service";

import type { CreateBudgetData, UpdateBudgetData } from "@/modules/app/interfaces/Budget";

const invalidateBudgetQueries = (
    queryClient: ReturnType<typeof useQueryClient>,
    budgetId?: string,
    refetchBudgetDetail = true,
) => {
    void queryClient.invalidateQueries({ queryKey: ["budgets"] });
    if (budgetId) {
        if (refetchBudgetDetail) {
            void queryClient.invalidateQueries({ queryKey: ["budget-detail", budgetId] });
        } else {
            void queryClient.invalidateQueries({
                queryKey: ["budget-detail", budgetId],
                refetchType: "none",
            });
        }
    }
};

export const useMutateBudgets = () => {
    const queryClient = useQueryClient();

    const createBudget = useMutation({
        mutationFn: (budgetData: CreateBudgetData) => postBudget(budgetData),
        onSuccess: () => {
            invalidateBudgetQueries(queryClient);
        },
    });

    const updateBudget = useMutation({
        mutationFn: ({
            id,
            data,
        }: {
            id: string;
            data: UpdateBudgetData;
        }) => patchBudget(id, data),
        onSuccess: (_data, variables) => {
            invalidateBudgetQueries(queryClient, variables.id);
        },
    });

    const removeBudget = useMutation({
        mutationFn: (id: string) => deleteBudget(id),
        onSuccess: (_data, id) => {
            // The detail is about to be left; mark its cache stale without requesting a record just deleted.
            invalidateBudgetQueries(queryClient, id, false);
        },
    });

    return {
        createBudget,
        updateBudget,
        removeBudget,
    };
};
