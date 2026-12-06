import {
    formatHistoryDayLabel,
    type HistoryDayGroup as HistoryDayGroupType,
} from "../utils/groupTransactionsByDay";

import { HistoryTransactionCard } from "./HistoryTransactionCard";

import type { Transaction } from "@/modules/app/interfaces/Transaction";
import { formatCurrency } from "@/utils/formatters/formatCurrency";

interface HistoryDayGroupProps {
    group:  HistoryDayGroupType;
    isLast: boolean;
    onViewDetails: (transaction: Transaction) => void;
    onDuplicate: (transaction: Transaction) => void;
    actionsDisabled?: boolean;
}

export const HistoryDayGroup = ({
    group,
    onViewDetails,
    onDuplicate,
    actionsDisabled = false,
}: HistoryDayGroupProps) => {
    const { day, monthYear, weekday } = formatHistoryDayLabel(group.date);

    const net = group.transactions.reduce((sum, transaction) => sum + (transaction.type === "INCOME" ? Math.abs(transaction.amount) : transaction.type === "EXPENSE" ? -Math.abs(transaction.amount) : 0), 0);
    return (
        <section className="mb-6 min-w-0">
            <h3 className="mb-3 flex items-center justify-between border-b border-light-10 px-1 py-3 text-xs font-bold uppercase tracking-wider text-helper">
                <span>{weekday}, {day} {monthYear}</span>
                <span className={net >= 0 ? "text-info" : "text-danger"}>{net >= 0 ? "+" : "−"}{formatCurrency(Math.abs(net))}</span>
            </h3>
            <div className="min-w-0 space-y-2">
                {group.transactions.map((transaction) => (
                    <div key={transaction.id}>
                        <HistoryTransactionCard
                            transaction={transaction}
                            onViewDetails={onViewDetails}
                            onDuplicate={onDuplicate}
                            actionsDisabled={actionsDisabled}
                        />
                    </div>
                ))}
            </div>
        </section>
    );
};
