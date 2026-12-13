import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router";

import {
    DASHBOARD_DEFAULT_CURRENCY,
} from "../utils/constants";
import { getDashboardGreetingKey, getFirstName } from "../utils/greeting";

import { useGetBalance } from "./useGetBalance";
import { useGetBudgetsHealth } from "./useGetBudgetsHealth";
import { useGetRecentActivity } from "./useGetRecentActivity";

import { useAuthStore } from "@/auth/authStore";
import { useDebounce } from "@/hooks/useDebounce";
import type { RecentActivityType } from "../interfaces/dashboard";

export const useDashboardPage = () => {
    const queryClient = useQueryClient();
    // Greeting from the signed-in user (page applies i18n)
    const user = useAuthStore((state) => state.user);
    const firstName = getFirstName(user?.name);
    const greetingKey = getDashboardGreetingKey();

    // Dashboard data fetches
    const {
        isLoading: isLoadingBalance,
        isError: isBalanceError,
        data: balanceData,
    } = useGetBalance();
    const {
        isLoading: isLoadingBudgets,
        isError: isBudgetsError,
        data: budgetsData,
    } =
        useGetBudgetsHealth();
    const [searchParams] = useSearchParams();
    const activityTypeParam = searchParams.get("activityType");
    const activityType: RecentActivityType =
        activityTypeParam === "INCOME" || activityTypeParam === "EXPENSE"
            ? activityTypeParam
            : "ALL";
    const [activityQuery, setActivityQuery] = useState("");
    const debouncedActivityQuery = useDebounce(activityQuery);
    const {
        isLoading: isLoadingActivity,
        isError: isActivityError,
        data: activityData,
    } =
        useGetRecentActivity({
            type: activityType,
            query: debouncedActivityQuery,
            limit: 5,
        });
    const retryBalance = () => queryClient.resetQueries({ queryKey: ["dashboard", "balance"], exact: true });
    const retryBudgets = () => queryClient.resetQueries({ queryKey: ["dashboard", "budgets-health"], exact: true });
    const retryActivity = () => queryClient.resetQueries({ queryKey: ["dashboard", "recent-activity"], exact: false });

    // Derived card props
    const balance = balanceData?.data;
    const budgets = budgetsData?.data ?? [];
    const activities = activityData?.data ?? [];

    return {
        firstName,
        greetingKey,
        currency: DASHBOARD_DEFAULT_CURRENCY,
        isLoadingBalance,
        isBalanceError,
        retryBalance,
        isLoadingBudgets,
        isBudgetsError,
        retryBudgets,
        isLoadingActivity,
        isActivityError,
        retryActivity,
        balanceTotal: balance?.total ?? 0,
        percentageChangeLastMonth: balance?.percentageChangeLastMonth ?? 0,
        monthIncome: balance?.monthIncome ?? 0,
        monthExpenses: balance?.monthExpenses ?? 0,
        budgets,
        activities,
        activityType,
        activityQuery,
        setActivityQuery,
    };
};
