import { useState } from "react";
import { useParams } from "react-router";
import { Plus, Receipt } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useWalletViewPage } from "./hooks/useWalletViewPage";
import { WalletViewHeader } from "./components/WalletViewHeader";
import { WalletTransactionsPanel } from "./components/panel/WalletTransactionsPanel";
import { WalletMembersPanel } from "./components/panel/WalletMembersPanel";
import { WalletSettingsPanel } from "./components/panel/WalletSettingsPanel";
import { WalletInfoPanel } from "./components/panel/WalletInfoPanel";
import { WalletRecurringPanel } from "./components/panel/WalletRecurringPanel";
import { getWalletAllowedTransactionTypes } from "./utils/tabs/walletViewTabs";
import { NewTransactionModal } from "../../components/newTransaction/NewTransactionModal";
import { ScheduleTransactionModal } from "../../components/scheduleTransaction/ScheduleTransactionModal";
import { DeleteTransactionModal } from "./components/modal/DeleteTransactionModal";
import { DeleteWalletModal } from "./components/modal/DeleteWalletModal";
import { InviteWalletMemberModal } from "./components/modal/InviteWalletMemberModal";
import { RemoveWalletMemberModal } from "./components/modal/RemoveWalletMemberModal";
import { useDeleteRecurring } from "../../components/scheduleTransaction/hooks/useMutateRecurring";
import type { Recurring } from "../../components/scheduleTransaction/interfaces/Recurring";
import { CustomModal } from "@/components/custom/CustomModal";
import { Button } from "@/components/controls/Button";
import { SearchInput } from "@/components/controls/SearchInput";
import { TabFilter } from "@/components/controls/TabFilter";
import { Select } from "@/components/controls/Select";
import { toast } from "sonner";

import { CustomEmptyState } from "@/components/custom/CustomEmptyState";
import type { Transaction } from "@/modules/app/interfaces/Transaction";
import type { WalletMember } from "./interfaces/WalletMember";
import { CsvImportButton } from "./components/CsvImportButton";
import { AppPage } from "@/modules/app/components/AppPage";

export const WalletViewPage = () => {
    const { t } = useTranslation();
    const { id = "" } = useParams<{ id: string }>();
    const view = useWalletViewPage(id);
    const [isInfoDrawerOpen, setIsInfoDrawerOpen] = useState(false);
    const [isNewTransactionOpen, setIsNewTransactionOpen] = useState(false);
    const [editTransaction, setEditTransaction] = useState<Transaction | null>(null);
    const [viewTransaction, setViewTransaction] = useState<Transaction | null>(null);
    const [deleteTransaction, setDeleteTransaction] = useState<Transaction | null>(null);
    const [isScheduleOpen, setIsScheduleOpen] = useState(false);
    const [selectedCalendarDate, setSelectedCalendarDate] = useState("");
    const [calendarSchedule, setCalendarSchedule] = useState(false);
    const [isInviteOpen, setIsInviteOpen] = useState(false);
    const [memberToRemove, setMemberToRemove] = useState<WalletMember | null>(null);
    const [isDeleteWalletOpen, setIsDeleteWalletOpen] = useState(false);
    const [editRecurring, setEditRecurring] = useState<Recurring | null>(null);
    const [deleteRecurring, setDeleteRecurring] = useState<Recurring | null>(null);
    const [registerRecurring, setRegisterRecurring] = useState<Recurring | null>(null);
    const deleteRecurringMutation = useDeleteRecurring();
    const allowedTypes = getWalletAllowedTransactionTypes(view.memberCount);
    const filters = [
        { value: "overview", label: t("walletView.filterAll") },
        { value: "incomes", label: t("walletView.income") },
        { value: "expenses", label: t("walletView.expense") },
        { value: "recurring", label: t("walletView.filterAutomatic") },
        ...(view.memberCount <= 1 ? [{ value: "transfers", label: t("walletView.transfer") }] : []),
    ];
    const openTransaction = (transaction: Transaction) => {
        if (transaction.type === "TRANSFER") {
            setViewTransaction(transaction);
            return;
        }
        setEditTransaction(transaction);
    };

    if (view.isNotFound) {
        return (
            <CustomEmptyState
                title={t("walletView.notFound")}
                description={t("walletView.notFoundHint")}
                Icon={Receipt}
            />
        );
    }

    if (view.isWalletError && !view.wallet) {
        return (
            <AppPage>
                <div role="alert">
                    <h1 className="sr-only">{t("nav.wallets")}</h1>
                    <CustomEmptyState
                        title={t("common.loadError")}
                        description={t("common.connectionHint")}
                        Icon={Receipt}
                        buttonText={t("common.retry")}
                        onButtonClick={() => { void view.retryWallet() }}
                    />
                </div>
            </AppPage>
        );
    }

    return (
        <AppPage className="flex flex-col @3xl:flex-row">
            <section className="@container flex min-h-0 min-w-0 flex-1 flex-col">
                <WalletViewHeader
                    name={view.wallet?.name}
                    balance={view.wallet?.balance}
                    currency={view.wallet?.currency}
                    isLoading={view.isWalletLoading}
                    onOpenMembers={() => view.setTab("members")}
                    onOpenSettings={() => view.setTab("settings")}
                    onOpenPayments={() => view.setTab("overview")}
                    onOpenMobileInfo={() => setIsInfoDrawerOpen(true)}
                />

                {view.activeTab !== "members" && view.activeTab !== "settings" && (
                    <div className="wallet-transaction-tabs mb-4 flex flex-col gap-3">
                        <TabFilter
                            options={filters}
                            selected={view.activeTab}
                            keyFilter="tab"
                            onChange={(value) => view.setTab(value as typeof view.activeTab)}
                            responsive="scroll"
                            layoutId="walletTransactionFilters"
                        />
                        <div className="flex flex-col gap-3 @xl:flex-row @xl:items-center">
                            <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row">
                                <SearchInput
                                    id="txtSearchTransactions"
                                    placeholder={t("transactions.search")}
                                    className="w-full max-w-none min-w-0"
                                    syncToParams
                                />
                                {view.activeTab !== "recurring" ? (
                                    <Select
                                        id="walletTransactionSort"
                                        aria-label={`${t("walletView.sortTransactions")}: ${t(view.sort === "date,desc" ? "walletView.sortNewest" : "walletView.sortOldest")}`}
                                        value={view.sort}
                                        onChange={(event) => view.setSort(event.target.value)}
                                        className="w-full shrink-0 sm:w-52"
                                    >
                                        <option value="date,desc">{t("walletView.sortNewest")}</option>
                                        <option value="date,asc">{t("walletView.sortOldest")}</option>
                                    </Select>
                                ) : null}
                            </div>
                            <div className="flex shrink-0 items-center gap-2 @xl:ml-auto">
                                <CsvImportButton walletId={id} variant="secondary" className="h-10 flex-1 @xl:flex-none" />
                                <Button
                                    type="button"
                                    text={t("dashboard.newTransaction")}
                                    icon={<Plus className="h-4 w-4" />}
                                    onClick={() => setIsNewTransactionOpen(true)}
                                    className="h-10 flex-1 px-3 @xl:flex-none @xl:px-4"
                                />
                            </div>
                        </div>
                    </div>
                )}

                {view.activeTab === "members" ? (
                    <WalletMembersPanel
                        wallet={view.wallet}
                        isLoading={view.isWalletLoading}
                        onInviteMember={() => setIsInviteOpen(true)}
                        onRemoveMember={setMemberToRemove}
                    />
                ) : view.activeTab === "settings" ? (
                    <WalletSettingsPanel
                        wallet={view.wallet}
                        isLoading={view.isWalletLoading}
                        onDeleteWallet={() => setIsDeleteWalletOpen(true)}
                    />
                ) : view.activeTab === "recurring" ? (
                    <WalletRecurringPanel
                        recurring={view.recurring}
                        query={view.query}
                        isLoading={view.isLoadingRecurring}
                        currency={view.wallet?.currency ?? "USD"}
                        onSelectDate={(date, future) => {
                            setSelectedCalendarDate(date);
                            setCalendarSchedule(future);
                            if (future) { setIsScheduleOpen(true); }
                            else { setIsNewTransactionOpen(true); }
                        }}
                        onEditRecurring={setEditRecurring}
                        walletId={id}
                        onEditTransaction={setEditTransaction}
                    />
                ) : (
                    <WalletTransactionsPanel
                        query={view.query}
                        sort={view.sort}
                        transactions={view.transactions}
                        isLoading={view.isLoadingList}
                        isError={view.isListError}
                        onRetry={() => { void view.retryList?.(); }}
                        isFetchingNextPage={view.isFetchingNextPage}
                        hasNextPage={view.hasNextPage}
                        fetchNextPage={view.fetchNextPage}
                        currency={view.wallet?.currency}
                        showCategory={view.activeTab !== "transfers"}
                        showRegisteredBy={view.memberCount > 1}
                        onEditTransaction={openTransaction}
                        onDeleteTransaction={setDeleteTransaction}
                    />
                )}
            </section>

            <WalletInfoPanel
                isDesktopOpen
                isMobileOpen={isInfoDrawerOpen}
                onCloseMobile={() => setIsInfoDrawerOpen(false)}
                onSchedule={() => setIsScheduleOpen(true)}
                sidebarProps={{
                    ...view.sidebar,
                    onEditRecurring: setEditRecurring,
                    onDeleteRecurring: setDeleteRecurring,
                    onRegisterNow: setRegisterRecurring,
                }}
            />

            <NewTransactionModal isModalOpen={isNewTransactionOpen} setIsModalOpen={(open) => { setIsNewTransactionOpen(open); if (!open) { setSelectedCalendarDate(""); } }} walletId={id} initialType={view.transactionType} allowedTypes={allowedTypes} initialValues={selectedCalendarDate ? { date: selectedCalendarDate } : undefined} />

            <NewTransactionModal
                isModalOpen={Boolean(registerRecurring)}
                setIsModalOpen={(open) => { if (!open) { setRegisterRecurring(null); } }}
                walletId={id}
                initialType={registerRecurring?.type}
                allowedTypes={allowedTypes}
                initialValues={registerRecurring ? {
                    title: registerRecurring.title,
                    description: registerRecurring.description ?? "",
                    amount: String(Math.abs(registerRecurring.amount)),
                    date: registerRecurring.nextExecutionDate,
                    categoryId: registerRecurring.categoryId ?? "",
                } : undefined}
            />

            <NewTransactionModal isModalOpen={Boolean(editTransaction)} setIsModalOpen={(open) => { if (!open) { setEditTransaction(null); } }} mode="edit" transaction={editTransaction} />

            <NewTransactionModal isModalOpen={Boolean(viewTransaction)} setIsModalOpen={(open) => { if (!open) { setViewTransaction(null); } }} mode="view" transaction={viewTransaction} />

            <DeleteTransactionModal transaction={deleteTransaction} onClose={() => setDeleteTransaction(null)} />
            <ScheduleTransactionModal isModalOpen={isScheduleOpen} setIsModalOpen={(open) => { setIsScheduleOpen(open); if (!open) { setCalendarSchedule(false); setSelectedCalendarDate(""); } }} walletId={id} initialDate={calendarSchedule ? selectedCalendarDate : undefined} />
            <ScheduleTransactionModal isModalOpen={Boolean(editRecurring)} setIsModalOpen={(open) => { if (!open) {setEditRecurring(null);} }} walletId={id} recurring={editRecurring} />
            <InviteWalletMemberModal isOpen={isInviteOpen} walletId={id} walletName={view.wallet?.name} onClose={() => setIsInviteOpen(false)} />
            <RemoveWalletMemberModal isOpen={Boolean(memberToRemove)} walletId={id} member={memberToRemove} onClose={() => setMemberToRemove(null)} />
            <DeleteWalletModal isOpen={isDeleteWalletOpen} walletId={id} walletName={view.wallet?.name ?? ""} onClose={() => setIsDeleteWalletOpen(false)} />
            <CustomModal isModalOpen={Boolean(deleteRecurring)} setIsModalOpen={(open) => { if (!open) {setDeleteRecurring(null);} }} title={t("transactions.delete")}>
                <div className="space-y-5"><p className="text-sm text-helper">{t("walletView.deleteRecurringHint", { title: deleteRecurring?.title ?? "" })}</p><div className="flex justify-end gap-3"><Button type="button" variant="outline" text={t("common.cancel")} onClick={() => setDeleteRecurring(null)} /><Button type="button" variant="danger" text={t("transactions.delete")} disabled={deleteRecurringMutation.isPending} onClick={() => { if (!deleteRecurring) {return;} const promise = deleteRecurringMutation.mutateAsync({ id: deleteRecurring.id, walletId: id }); toast.promise(promise, { loading: t("common.loading"), success: t("transactions.deleteFallback"), error: (error: Error) => error.message }); void promise.then(() => setDeleteRecurring(null)); }} /></div></div>
            </CustomModal>
        </AppPage>
    );
};
