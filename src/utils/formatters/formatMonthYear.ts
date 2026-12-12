import { getActiveLanguage } from "@/i18n/i18n";
import { capitalizeDateLabel } from "@/utils/formatters/capitalizeDateLabel";

export const formatMonthYear = (date: string): string => {
    const normalizedDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T12:00:00` : date;
    const language = getActiveLanguage();
    const label = new Date(normalizedDate).toLocaleDateString(language === "es" ? "es-SV" : "en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
    return capitalizeDateLabel(label, language);
};
