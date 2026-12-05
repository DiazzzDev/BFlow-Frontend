export type RecentActivityType = "ALL" | "INCOME" | "EXPENSE";

export interface RecentActivityItem {
    id: string;
    type: "INCOME" | "EXPENSE";
    name: string;
    description: string | null;
    createdAt: string;
    date: string;
    amount: number;
    currency: string;
    walletName: string;
    source: string;
    categoryColor: string | null;
    categoryIcon: string | null;
}

export type BudgetHealthStatus = "OK" | "WARNING" | "CRITICAL" | "EXCEEDED";

export interface BudgetHealth {
    id: string;
    displayName: string;
    updatedAt: string;
    status: BudgetHealthStatus;
    budgetLimit?: number | null;
    spent?: number | null;
    remaining?: number | null;
    percentage?: number | null;
    color?: string | null;
}

export interface DashboardBalance {
    total: number;
    /** Percent units as returned by API (e.g. 8.4 = 8.4%). */
    percentageChangeLastMonth: number;
    /** Income registered month to date across all wallets the user belongs to. */
    monthIncome: number;
    /** Expenses registered month to date across all wallets the user belongs to. */
    monthExpenses: number;
}

export interface DashboardAverages {
    averageIncome: number;
    incomePercentageChangeLastMonth: number;
    averageExpenses: number;
    expensesPercentageChangeLastMonth: number;
}
