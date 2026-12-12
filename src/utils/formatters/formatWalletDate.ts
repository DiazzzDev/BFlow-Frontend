import { format, parseISO } from "date-fns";
import { enUS } from "date-fns/locale/en-US";
import { es } from "date-fns/locale/es";

import { getActiveLanguage } from "@/i18n/i18n";
import { capitalizeDateLabel } from "@/utils/formatters/capitalizeDateLabel";

export const formatWalletDate = (dateString?: string | null): string => {
    if (!dateString) {
        return "";
    }

    const date = parseISO(dateString);
    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const language = getActiveLanguage();
    const label = format(
        date,
        language === "es" ? "EEEE d 'de' MMMM" : "EEEE, MMMM d",
        { locale: language === "es" ? es : enUS },
    );

    return capitalizeDateLabel(label, language);
};
