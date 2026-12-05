export const PERIODICITY_VALUES = [
    "DAILY",
    "WEEKLY",
    "MONTHLY",
    "YEARLY",
] as const;

export type Periodicity = (typeof PERIODICITY_VALUES)[number];

export const PERIODICITY_LABELS: Record<Periodicity, string> = {
    DAILY: "Diario",
    WEEKLY: "Semanal",
    MONTHLY: "Mensual",
    YEARLY: "Anual",
};

export const PERIODICITY_FORM_OPTIONS: Array<{
    value: Periodicity;
    label: string;
}> = PERIODICITY_VALUES.map((value) => ({
    value,
    label: PERIODICITY_LABELS[value],
}));

export const RECURRING_FREQUENCY_VALUES = ["ONCE", ...PERIODICITY_VALUES] as const;
export type RecurringFrequency = (typeof RECURRING_FREQUENCY_VALUES)[number];
export const RECURRING_FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
    ONCE: "Una vez",
    ...PERIODICITY_LABELS,
};
export const RECURRING_FREQUENCY_OPTIONS = RECURRING_FREQUENCY_VALUES.map((value) => ({
    value,
    label: RECURRING_FREQUENCY_LABELS[value],
}));
