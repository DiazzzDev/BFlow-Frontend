import { getActiveLanguage } from "@/i18n/i18n";

export const capitalizeDateLabel = (label: string, language: string = getActiveLanguage()) => {
    if (language !== "es" || label.length === 0) {
        return label;
    }

    return `${label.charAt(0).toLocaleUpperCase("es-SV")}${label.slice(1)}`;
};
