import { format, isSameYear, parseISO } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import { es } from "date-fns/locale/es";

import { getActiveLanguage } from "@/i18n/i18n";
import { capitalizeDateLabel } from "@/utils/formatters/capitalizeDateLabel";
import type { Transaction } from "@/modules/app/interfaces/Transaction";

export interface HistoryDayGroup {
    dayKey: string;
    date: Date;
    transactions: Transaction[];
}

export const groupTransactionsByDay = (
    transactions: Transaction[],
    direction: "asc" | "desc" = "desc",
): HistoryDayGroup[] => {
    const groups = new Map<string, Transaction[]>();

    for (const transaction of transactions) {
        const dayKey = format(parseISO(transaction.date), "yyyy-MM-dd");

        if (!groups.has(dayKey)) {
            groups.set(dayKey, []);
        }

        groups.get(dayKey)?.push(transaction);
    }

    return Array.from(groups.entries())
        .map(([dayKey, dayTransactions]) => ({
            dayKey,
            date: parseISO(dayKey),
            transactions: dayTransactions.sort(
                (left, right) =>
                    (parseISO(left.date).getTime() - parseISO(right.date).getTime()) *
                    (direction === "asc" ? 1 : -1),
            ),
        }))
        .sort((left, right) =>
            (left.date.getTime() - right.date.getTime()) *
            (direction === "asc" ? 1 : -1),
        );
};

export const formatHistoryDayLabel = (date: Date) => {
    const language = getActiveLanguage();
    const locale = language === "es" ? es : enUS;
    const pattern = language === "es"
        ? isSameYear(date, new Date())
            ? "EEEE d 'de' MMMM"
            : "EEEE d 'de' MMMM 'de' yyyy"
        : "EEE, MMM d, yyyy";

    return capitalizeDateLabel(format(date, pattern, { locale }), language);
};
