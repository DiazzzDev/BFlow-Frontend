import { formatLocalDateInput } from "./formatLocalDateInput";

export const formatDateInputValue = (date: string) => date.slice(0, 10);

export const formatTodayDateInputValue = () =>
    formatLocalDateInput(new Date());
