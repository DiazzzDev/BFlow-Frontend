import type { TransactionType } from "@/modules/app/interfaces/Transaction";

export interface WalletDetails {
    lastActivity: string;
    highestExpense: string;
    highestExpenseAmount?: number | null;
    expensesThisMonth?: number;
    transactions: number;
    initialValue: number;
    upcoming: UpcomingTransaction[];
}

export interface UpcomingTransaction {
    id?: string;
    title: string;
    amount: number;
    type: Exclude<TransactionType, "TRANSFER">;
    nextExecutionDate: string;
    active?: boolean;
}
