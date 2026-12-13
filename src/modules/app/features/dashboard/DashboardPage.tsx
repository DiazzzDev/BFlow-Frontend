import { useTranslation } from "react-i18next";
import { SiClaude } from "@icons-pack/react-simple-icons";

import { BalanceCard } from "./components/BalanceCard";
import { BudgetsHealthCard } from "./components/BudgetsHealthCard";
import { QuickRegisterCard } from "./components/QuickRegisterCard";
import { RecentActivityCard } from "./components/RecentActivityCard";
import { DashboardWallets } from "./components/DashboardWallets";
import { useDashboardPage } from "./hooks/useDashboardPage";

import { Button } from "@/components/controls/Button";
import { getClaudeConnectorUrl } from "@/utils/claudeConnector";
import { AppPage } from "@/modules/app/components/AppPage";
import { PageHeader } from "@/modules/app/components/PageHeader";

export const DashboardPage = () => {
    const { t } = useTranslation();
    const page = useDashboardPage();
    const claudeConnectorUrl = getClaudeConnectorUrl();

    return (
        <AppPage>
            <PageHeader
                title={<>{t(page.greetingKey)}{page.firstName ? `, ${page.firstName}` : ""}</>}
                subtitle={t("dashboard.subtitle")}
                action={claudeConnectorUrl ? (
                    <Button
                        type="button"
                        variant="outline"
                        text={t("settings.connectClaude")}
                        icon={<SiClaude className="h-4 w-4 text-orange-600" aria-hidden="true" />}
                        href={claudeConnectorUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-fit"
                    />
                ) : null}
            />

            <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] lg:items-start">
                <div className="contents lg:order-1 lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
                    <div className="order-2 min-w-0">
                        <BalanceCard
                            isLoading={page.isLoadingBalance}
                            isError={page.isBalanceError}
                            onRetry={() => { void page.retryBalance() }}
                            total={page.balanceTotal}
                            currency={page.currency}
                            monthIncome={page.monthIncome}
                            monthExpenses={page.monthExpenses}
                        />
                    </div>
                    <div className="order-4 min-w-0">
                        <RecentActivityCard
                            isLoading={page.isLoadingActivity}
                            isError={page.isActivityError}
                            onRetry={() => { void page.retryActivity() }}
                            activities={page.activities}
                            activityType={page.activityType}
                            activityQuery={page.activityQuery}
                            onActivityQueryChange={page.setActivityQuery}
                        />
                    </div>
                </div>
                <div className="contents lg:order-2 lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
                    <div className="order-1 min-w-0">
                        <QuickRegisterCard />
                    </div>
                    <div className="order-3 min-w-0">
                        <BudgetsHealthCard
                            isLoading={page.isLoadingBudgets}
                            isError={page.isBudgetsError}
                            onRetry={() => { void page.retryBudgets() }}
                            budgets={page.budgets}
                        />
                    </div>
                </div>
            </div>
            <DashboardWallets />
        </AppPage>
    );
};
