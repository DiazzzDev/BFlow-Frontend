import { BUDGET_VIEW_TABS, type BudgetViewTab } from "../utils/tabs/budgetViewTabs";
import { useTranslation } from "react-i18next";
import { SegmentedControl } from "@/components/controls/SegmentedControl";

interface BudgetViewTabsProps {
    activeTab: BudgetViewTab;
    onChange: (tab: BudgetViewTab) => void;
    className?: string;
}

export const BudgetViewTabs = ({
    activeTab,
    onChange,
    className = "mb-5",
}: BudgetViewTabsProps) => {
    const { t } = useTranslation();
    return (
        <div className={className}>
            <SegmentedControl
                options={BUDGET_VIEW_TABS.map((tab) => ({
                    value: tab.id,
                    label: t(`budgetView.${tab.id}`, { defaultValue: tab.label }),
                }))}
                selected={activeTab}
                onChange={(value) => onChange(value as BudgetViewTab)}
                ariaLabel={t("budgetView.overview")}
                layoutId="budget-view-tabs"
                responsive="scroll"
            />
        </div>
    );
};
