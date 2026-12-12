import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { Recurring } from "@/modules/app/components/scheduleTransaction/interfaces/Recurring";
import type { RecurringFrequency } from "@/modules/app/interfaces/Periodicity";
import { RECURRING_FREQUENCY_OPTIONS } from "@/modules/app/interfaces/Periodicity";
import { CustomEmptyState } from "@/components/custom/CustomEmptyState";
import { formatCurrency } from "@/utils/formatters/formatCurrency";
import { getTransactionAmountClassName } from "@/utils/getTransactionAmountClassName";
import { capitalizeDateLabel } from "@/utils/formatters/capitalizeDateLabel";
import { Badge } from "@/components/controls/Badge";
import type { Transaction } from "@/modules/app/interfaces/Transaction";
import { getAllWalletTransactions } from "../../walletView.service";

interface WalletRecurringPanelProps {
    recurring: Recurring[];
    query: string;
    isLoading: boolean;
    currency: string;
    onSelectDate: (date: string, future: boolean) => void;
    onEditRecurring: (recurring: Recurring) => void;
    walletId: string;
    onEditTransaction: (transaction: Transaction) => void;
}

const toDateKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const isSameMonth = (date: Date, month: Date) =>
    date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();

const occurrencesForMonth = (recurring: Recurring, month: Date) => {
    const start = new Date(`${recurring.startDate}T12:00:00`);
    const end = recurring.endDate ? new Date(`${recurring.endDate}T12:00:00`) : null;
    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    const cursor = new Date(start);
    const interval = Math.max(1, recurring.intervalValue);
    const dates: Date[] = [];

    if (recurring.frequency === "ONCE") {
        return start >= firstDay && start <= lastDay && (!end || start <= end) ? [start] : [];
    }

    while (cursor <= lastDay && dates.length < 40) {
        if (cursor >= firstDay && (!end || cursor <= end)) {
            dates.push(new Date(cursor));
        }

        switch (recurring.frequency) {
            case "DAILY":
                cursor.setDate(cursor.getDate() + interval);
                break;
            case "WEEKLY":
                cursor.setDate(cursor.getDate() + interval * 7);
                break;
            case "MONTHLY":
                cursor.setMonth(cursor.getMonth() + interval);
                break;
            case "YEARLY":
                cursor.setFullYear(cursor.getFullYear() + interval);
                break;
        }
    }

    return dates;
};

export const WalletRecurringPanel = ({ recurring, query, isLoading, currency, onSelectDate, onEditRecurring, walletId, onEditTransaction }: WalletRecurringPanelProps) => {
    const { t, i18n } = useTranslation();
    const [type, setType] = useState<"ALL" | "EXPENSE" | "INCOME" | "TRANSFER">("ALL");
    const [frequency, setFrequency] = useState<"ALL" | RecurringFrequency>("ALL");
    const [visibleIds, setVisibleIds] = useState<Set<string>>(() => new Set());
    const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const { data: transactions = [] } = useQuery({
        queryKey: ["wallet-calendar-transactions", walletId],
        queryFn: () => getAllWalletTransactions(walletId),
        enabled: Boolean(walletId),
        staleTime: 60_000,
    });

    const filteredRecurring = useMemo(
        () => recurring.filter((item) =>
            (type !== "TRANSFER" && (type === "ALL" || item.type === type)) &&
            (frequency === "ALL" || item.frequency === frequency) &&
            item.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
        ),
        [frequency, query, recurring, type],
    );
    const visibleRecurring = useMemo(
        () => filteredRecurring.filter((item) => visibleIds.size === 0 || visibleIds.has(item.id)),
        [filteredRecurring, visibleIds],
    );
    const calendarItems = useMemo(() => {
        const entries = new Map<string, Recurring[]>();
        visibleRecurring.forEach((item) => {
            occurrencesForMonth(item, month).forEach((date) => {
                const dateKey = toDateKey(date);
                entries.set(dateKey, [...(entries.get(dateKey) ?? []), item]);
            });
        });
        return entries;
    }, [month, visibleRecurring]);
    const calendarDays = useMemo(() => {
        const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
        const gridStart = new Date(firstDay);
        gridStart.setDate(firstDay.getDate() - firstDay.getDay());
        return Array.from({ length: 42 }, (_, index) => {
            const day = new Date(gridStart);
            day.setDate(gridStart.getDate() + index);
            return day;
        });
    }, [month]);
    const todayKey = toDateKey(new Date());
    const transactionsByDate = useMemo(() => {
        const prefix = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
        const map = new Map<string, Transaction[]>();
        transactions.filter((transaction) => transaction.date.slice(0, 7) === prefix && (type === "ALL" || transaction.type === type) && transaction.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
            .forEach((transaction) => {
                const dateKey = transaction.date.slice(0, 10);
                map.set(dateKey, [...(map.get(dateKey) ?? []), transaction]);
            });
        return map;
    }, [month, query, transactions, type]);

    const toggleVisibility = (id: string) => {
        setVisibleIds((current) => {
            const next = new Set(current.size === 0 ? filteredRecurring.map((item) => item.id) : current);
            if (next.has(id)) {next.delete(id);}
            else {next.add(id);}
            return next;
        });
    };

    if (isLoading) {return <div className="mx-7 h-96 animate-pulse bg-light-5" />;}

    return (
        <div className="grid min-h-[32rem] flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[minmax(16rem,1fr)_minmax(0,2fr)]">
            <aside className="min-h-0 space-y-5 border-r border-light-10 px-7 py-6 lg:overflow-y-auto">
                <div className="flex items-center gap-2 text-sm font-semibold text-light">
                    <SlidersHorizontal className="h-4 w-4" />
                    {t("walletView.recurringFilters")}
                </div>
                <div className="space-y-3">
                    <div>
                    <p className="mb-2 text-sm font-semibold text-helper">{t("walletView.recurringType")}</p>
                    <div className="flex flex-wrap gap-2" aria-label={t("walletView.recurringType")}>
                        {([["ALL", t("walletView.recurringAllTypes")], ["EXPENSE", t("walletView.expense")], ["INCOME", t("walletView.income")], ["TRANSFER", t("history.transfer")]] as const).map(([value, label]) => <Badge key={value} selected={type === value} onClick={() => setType(value)}>{label}</Badge>)}
                    </div>
                    </div>
                    <div>
                    <p className="mb-2 text-sm font-semibold text-helper">{t("walletView.recurringFrequency")}</p>
                    <div className="flex flex-wrap gap-2" aria-label={t("walletView.recurringFrequency")}>
                        {([["ALL", t("walletView.recurringAllFrequencies")], ...RECURRING_FREQUENCY_OPTIONS.map((option) => [option.value, t(`budgets.periods.${option.value.toLowerCase()}`, { defaultValue: option.label })] as const)] as const).map(([value, label]) => <Badge key={value} selected={frequency === value} onClick={() => setFrequency(value)}>{label}</Badge>)}
                    </div>
                    </div>
                </div>
                <div className="border-t border-light-10 pt-4">
                    <h2 className="mb-3 text-sm font-semibold text-light">{t("walletView.recurringList")}</h2>
                    {filteredRecurring.length === 0 ? (
                        <CustomEmptyState title={t("walletView.noRecurring")} description={t("walletView.noRecurringHint")} Icon={CalendarDays} className="m-0! p-4!" />
                    ) : (
                        <ul className="space-y-1">
                            {filteredRecurring.map((item) => {
                                const checked = visibleIds.size === 0 || visibleIds.has(item.id);
                                return (
                                    <li key={item.id} className="flex items-center gap-2 py-2">
                                        <input type="checkbox" checked={checked} onChange={() => toggleVisibility(item.id)} aria-label={item.title} className="size-4 cursor-pointer accent-primary" />
                                        <div className="min-w-0 flex-1">
                                            <button type="button" onClick={() => onEditRecurring(item)} className="block max-w-full truncate text-left text-sm font-medium text-light hover:text-primary">{item.title}</button>
                                            <p className="text-xs text-helper">{RECURRING_FREQUENCY_OPTIONS.find((option) => option.value === item.frequency)?.label} · {t("walletView.nextOccurrence", { date: capitalizeDateLabel(new Intl.DateTimeFormat(i18n.language === "es" ? "es-SV" : "en-US", { day: "numeric", month: "short" }).format(new Date(`${item.nextExecutionDate}T12:00:00`))) })}</p>
                                        </div>
                                        <span className={`text-xs font-semibold ${getTransactionAmountClassName(item.type, item.amount)}`}>{formatCurrency(item.amount, currency)}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </aside>

            <section className="flex min-h-0 flex-col overflow-hidden">
                <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-light-10 px-1">
                    <button type="button" aria-label={t("walletView.previousMonth")} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="cursor-pointer p-2 text-helper transition-colors hover:text-light">
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <h2 className="text-base font-semibold text-light">{capitalizeDateLabel(new Intl.DateTimeFormat(i18n.language === "es" ? "es-SV" : "en-US", { month: "long", year: "numeric" }).format(month))}</h2>
                    <button type="button" aria-label={t("walletView.nextMonth")} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="cursor-pointer p-2 text-helper transition-colors hover:text-light">
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </header>
                <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-[auto_repeat(6,minmax(0,1fr))]">
                    {["D", "L", "M", "X", "J", "V", "S"].map((day) => (
                        <div key={day} className="border-b border-r border-light-10 py-2 text-center text-sm font-medium text-helper last:border-r-0">{day}</div>
                    ))}
                    {calendarDays.map((day) => {
                        const dateKey = toDateKey(day);
                        const entries = calendarItems.get(dateKey) ?? [];
                        const dayTransactions = transactionsByDate.get(dateKey) ?? [];
                        const isToday = dateKey === todayKey;
                        return (
                            <div key={dateKey} role="button" tabIndex={0} onClick={() => onSelectDate(dateKey, dateKey > todayKey)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelectDate(dateKey, dateKey > todayKey); } }} aria-label={`${dateKey}${isToday ? `, ${t("dates.today")}` : ""}`} className={`min-h-0 overflow-hidden border-b border-r border-light-10 p-1.5 text-left transition-colors hover:bg-primary-5 sm:p-2 ${isSameMonth(day, month) ? "" : "opacity-35"}`}>
                                <span className={`inline-flex size-7 items-center justify-center rounded-full text-sm ${isToday ? "bg-primary font-semibold text-white" : "text-helper"}`}>{day.getDate()}</span>
                                <span className="mt-1 hidden space-y-1 overflow-hidden sm:block">
                                    {dayTransactions.map((transaction) => (
                                        <button key={transaction.id} type="button" onClick={(event) => { event.stopPropagation(); onEditTransaction(transaction); }} className={`block w-full truncate border-l-2 px-1 text-left text-xs font-medium hover:underline ${transaction.type === "INCOME" ? "border-info text-info" : transaction.type === "EXPENSE" ? "border-danger text-danger" : "border-primary text-primary"}`} title={`${transaction.title} · ${formatCurrency(Math.abs(transaction.amount), currency)}`}>{transaction.title}</button>
                                    ))}
                                    {entries.map((item) => (
                                        <button key={item.id} type="button" onClick={(event) => { event.stopPropagation(); onEditRecurring(item); }} className={`block w-full truncate border-l-2 px-1 text-left text-xs font-medium hover:underline ${item.type === "INCOME" ? "border-info text-info" : "border-danger text-danger"}`}>{item.title}</button>
                                    ))}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
};
