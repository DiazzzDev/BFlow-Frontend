import { HISTORY_TYPE_TABS } from "../filters";
import { useTranslation } from "react-i18next";

import { SearchInput } from "@/components/controls/SearchInput";
import { TabFilter } from "@/components/controls/TabFilter";

interface HistoryFiltersProps {
    selectedType: string;
}

export const HistoryFilters = ({ selectedType }: HistoryFiltersProps) => {
    const { t } = useTranslation();
    const tabs = HISTORY_TYPE_TABS.map((tab) => ({ ...tab, label: t(`history.${tab.value === "ALL" ? "all" : tab.value === "INCOME" ? "income" : tab.value === "EXPENSE" ? "expense" : "transfer"}`, { defaultValue: tab.label }) }));
    return (
        <div className="mb-4 flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between lg:mb-5 lg:flex-nowrap">
            <SearchInput
                id="txtSearchHistory"
                placeholder={t("history.search")}
                syncToParams
                className="w-full max-w-none min-w-0 sm:max-w-xs"
            />
            <TabFilter
                options={tabs}
                selected={selectedType}
                keyFilter="type"
                responsive="scroll"
                layoutId="historyTypeFilter"
            />
        </div>
    );
};
