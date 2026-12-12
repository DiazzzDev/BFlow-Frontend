import { Link } from "react-router";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

import { NewTransactionModal } from "../../components/newTransaction/NewTransactionModal";

import { WalletForm } from "./components/WalletForm";
import { WalletInvitationsButton } from "./components/WalletInvitationsButton";
import { WalletInvitationsSidebar } from "./components/WalletInvitationsSidebar";
import { WalletList } from "./components/WalletList";
import { WalletsHistoryList } from "./components/WalletsHistoryList";
import { WalletsHistoryPanel } from "./components/WalletsHistoryPanel";
import { useWalletsPage } from "./hooks/useWalletsPage";
import { WALLETS_TYPE_TABS } from "./utils/filters";

import { CustomModal } from "@/components/custom/CustomModal";
import { Pagination } from "@/components/Pagination";
import { PaginationSelect } from "@/components/PaginationSelect";
import { SearchInput } from "@/components/controls/SearchInput";
import { Button } from "@/components/controls/Button";
import { TabFilter } from "@/components/controls/TabFilter";
import { AppPage } from "@/modules/app/components/AppPage";
import { PageHeader } from "@/modules/app/components/PageHeader";

export const WalletsPage = () => {
    const { t } = useTranslation();
    const page = useWalletsPage();
    const walletTabs = WALLETS_TYPE_TABS.map((tab) => ({ ...tab, label: t(tab.value === "MINE" ? "wallets.mine" : "wallets.shared") }));

    return (
        <AppPage className="flex flex-col">
            <PageHeader
                title={t("nav.wallets")}
                action={(
                    <>
                        <WalletInvitationsButton
                            count={page.pendingInvitationsCount}
                            onClick={page.openInvitations}
                            className="w-full sm:w-auto"
                        />
                        <Button
                            type="button"
                            onClick={page.openCreateModal}
                            text={t("wallets.create")}
                            className="w-full sm:w-auto"
                        />
                    </>
                )}
            />

            <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <section className="flex min-w-0 flex-col">
                <div className="mb-5 flex flex-col justify-between gap-3 lg:flex-row">
                    <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
                        <SearchInput
                            id="txtSearch"
                            placeholder={t("wallets.search")}
                            syncToParams
                        />
                        <TabFilter
                            options={walletTabs}
                            selected={page.walletType}
                            keyFilter="walletType"
                            responsive="scroll"
                        />
                    </div>

                    <button
                        type="button"
                        onClick={page.openHistory}
                        className="w-full cursor-pointer rounded-xl bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-light transition-colors hover:bg-white/[0.08] lg:hidden"
                    >
                        {t("wallets.history")}
                    </button>
                </div>

                <div className="flex min-h-0 flex-1 flex-col">
                    <WalletList
                        wallets={page.wallets}
                        isLoading={page.isLoadingWallets}
                        isError={page.isWalletsError}
                        onRetry={() => { void page.retryWallets() }}
                        query={page.query}
                        walletType={page.walletType}
                        ownerLabel={page.ownerLabel}
                        showCreateButton={page.showCreateButton}
                        onCreate={page.openCreateModal}
                    />
                </div>

                {!page.isLoadingWallets && page.totalWallets > 0 && (
                    <div className="mt-4 flex flex-col items-center gap-3 border-t border-light-10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                        <PaginationSelect
                            totalItems={page.totalWallets}
                            numberOfElements={page.numberOfElements}
                        />
                        <Pagination totalPages={page.totalPages} />
                    </div>
                )}
            </section>

            <aside className="app-list-surface hidden min-h-0 min-w-0 flex-col rounded-2xl border border-white/[0.05] p-4 lg:flex">
                <WalletsHistoryPanel
                    history={page.history}
                    isLoading={page.isLoadingHistory}
                    actionsDisabled={page.isDuplicating}
                    skeletonCount={page.historyPageSize}
                    viewportRef={page.historyViewportRef}
                    onViewDetails={page.handleViewDetails}
                    onDuplicate={page.handleDuplicate}
                />
            </aside>
            </div>

            <button
                type="button"
                aria-label={t("wallets.closeHistory")}
                aria-hidden={!page.isHistoryOpen}
                inert={!page.isHistoryOpen}
                onClick={page.closeHistory}
                className={`fixed inset-0 z-40 bg-surface-hard/70 transition-opacity lg:hidden ${
                    page.isHistoryOpen
                        ? "opacity-100"
                        : "pointer-events-none opacity-0"
                }`}
            />
            <aside
                aria-hidden={!page.isHistoryOpen}
                inert={!page.isHistoryOpen}
                className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col border-l border-light-10 bg-surface [background-image:var(--surface-gradient)] transition-transform duration-300 ease-out lg:hidden ${
                    page.isHistoryOpen ? "translate-x-0" : "translate-x-full"
                }`}
            >
                <div className="flex items-center justify-between border-b border-light-10 px-4 py-4">
                    <h2 className="text-lg font-semibold text-light">{t("wallets.history")}</h2>
                    <div className="flex items-center gap-2">
                        <Link
                            to="/app/history"
                            className="text-sm font-medium text-primary transition-colors hover:opacity-80"
                        >
                            {t("wallets.viewMore")}
                        </Link>
                        <button
                            type="button"
                            onClick={page.closeHistory}
                            aria-label={t("wallets.closeHistory")}
                            className="cursor-pointer rounded-lg p-1.5 text-helper transition-colors hover:bg-light-5 hover:text-light"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                    <WalletsHistoryList
                        history={page.history}
                        isLoading={page.isLoadingHistory}
                        actionsDisabled={page.isDuplicating}
                        skeletonCount={page.historyPageSize}
                        onViewDetails={page.handleViewDetails}
                        onDuplicate={page.handleDuplicate}
                    />
                </div>
            </aside>

            <CustomModal
                isModalOpen={page.isModalOpen}
                setIsModalOpen={page.setIsModalOpen}
                title={t("wallets.newTitle")}
                maxWidth="max-w-md"
                showHeaderDivider={false}
            >
                <WalletForm
                    key={page.isModalOpen ? "open" : "closed"}
                    onSuccess={page.closeCreateModal}
                />
            </CustomModal>

            <WalletInvitationsSidebar
                isOpen={page.isInvitationsOpen}
                onClose={page.closeInvitations}
            />

            <NewTransactionModal
                isModalOpen={Boolean(page.viewTransaction)}
                setIsModalOpen={(open) => {
                    if (!open) {
                        page.closeViewTransaction();
                    }
                }}
                mode="view"
                transaction={page.viewTransaction}
            />
        </AppPage>
    );
};
