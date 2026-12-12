import { ArrowUpRight, Star } from "lucide-react";
import { Link } from "react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useGetWallets } from "../../wallets/hooks/useGetWallets";
import { useMutateWallets } from "../../wallets/hooks/useMutateWallets";
import { useAuthStore } from "@/auth/authStore";
import { formatCurrency } from "@/utils/formatters/formatCurrency";
import { useStartProCheckout } from "@/modules/home/features/landing/hooks/useStartProCheckout";
import { LANDING_PEOPLE } from "@/modules/home/features/landing/utils/landingContent";
import { CustomModal } from "@/components/custom/CustomModal";

import { AddWalletCard } from "./AddWalletCard";
import { ProUpsellCard } from "./ProUpsellCard";
import { WalletForm } from "../../wallets/components/WalletForm";

export const DashboardWallets = () => {
    const { t } = useTranslation();
    const { data, isLoading } = useGetWallets("MINE", "", 0, 50);
    const { makeDefaultWallet } = useMutateWallets();
    const handleProClick = useStartProCheckout({ fetchPlansOnMount: false });
    const [isCreateWalletModalOpen, setIsCreateWalletModalOpen] = useState(false);
    const user = useAuthStore((state) => state.user);
    const userId = user?.id ?? "";
    const userAvatar = user?.pictureUrl ?? user?.profile?.pictureUrl;
    const wallets = data?.data.content ?? [];
    const proAvatars = [
        { src: userAvatar ?? undefined, name: user?.name?.trim() || t("dashboard.profileAvatar") },
        ...LANDING_PEOPLE.slice(1, 3).map((person) => ({ src: person.avatar, name: person.name })),
    ];

    if (isLoading || wallets.length < 2) { return null; }

    return (
        <>
        <section className="mt-8 mb-12 pb-8">
            <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-semibold text-light">{t("dashboard.myWallets")}</h2>
                    <span className="rounded-full bg-light-5 px-2.5 py-1 text-xs font-medium text-helper">{t("dashboard.walletCount", { count: wallets.length })}</span>
                </div>
                <Link to="/app/wallets" className="text-sm font-medium text-primary hover:underline">{t("dashboard.viewWallets")}</Link>
            </div>
            <div className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {wallets.map((wallet) => {
                    const isDefault = Boolean(wallet.defaultWallet);
                    const canSetDefault = wallet.role.toUpperCase() === "OWNER";
                    return (
                        <article key={wallet.id} className={`ios-surface flex h-full min-w-0 flex-col rounded-2xl bg-surface p-4 transition-[filter] [background-image:var(--surface-gradient)] hover:brightness-105 ${isDefault ? "border-primary/40" : "border-light-10"}`}>
                            <div className="relative flex min-w-0 items-start justify-between gap-2">
                                <Link to={`/app/wallets/${wallet.id}`} className="min-w-0 flex-1 rounded-xl py-1 pr-2 focus-visible:outline-2 focus-visible:outline-primary">
                                    <h3 className="truncate font-semibold text-light">{wallet.name}</h3>
                                    <p className="mt-3 text-[1.7rem] font-semibold tracking-tight tabular-nums text-light">{formatCurrency(wallet.balance, wallet.currency)}</p>
                                    <div className="mt-2 flex min-h-4 items-center gap-2 text-xs text-helper">
                                        <span>{wallet.currency}</span>
                                        {(wallet.memberCount ?? 1) > 1 ? <><span aria-hidden="true">·</span><span>{t("dashboard.memberCount", { count: wallet.memberCount })}</span></> : null}
                                    </div>
                                </Link>
                                <button type="button" disabled={isDefault || !canSetDefault || makeDefaultWallet.isPending} onClick={() => makeDefaultWallet.mutate(wallet.id)} aria-label={t("dashboard.setDefaultWallet", { name: wallet.name })} aria-pressed={isDefault} className={`shrink-0 cursor-pointer rounded-full p-1.5 transition-colors disabled:cursor-default ${isDefault ? "text-primary" : "text-helper hover:text-primary"}`}><Star className="size-4" fill={isDefault ? "currentColor" : "none"} /></button>
                            </div>
                            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-light-10 pt-3">
                                <Link to={`/app/wallets/${wallet.id}?tab=expenses`} onClick={(event) => event.stopPropagation()} className="inline-flex h-9 items-center justify-center rounded-lg bg-light-5 px-3 text-xs font-medium text-light transition-colors hover:bg-light-10">{t("dashboard.expenses")}</Link>
                                <Link to={`/app/wallets/${wallet.id}?tab=incomes`} onClick={(event) => event.stopPropagation()} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary-dark"><ArrowUpRight className="size-3.5" />{t("dashboard.income")}</Link>
                            </div>
                        </article>
                    );
                })}
                {wallets.length === 2 ? (
                    <ProUpsellCard
                        userId={userId}
                        onStartTrial={() => void handleProClick()}
                        avatars={proAvatars}
                        userCount={80}
                    />
                ) : null}
                <AddWalletCard onCreate={() => setIsCreateWalletModalOpen(true)} />
            </div>
        </section>
        <CustomModal
            isModalOpen={isCreateWalletModalOpen}
            setIsModalOpen={setIsCreateWalletModalOpen}
            title={t("wallets.newTitle")}
            maxWidth="max-w-md"
            showHeaderDivider={false}
        >
            <WalletForm onSuccess={() => setIsCreateWalletModalOpen(false)} />
        </CustomModal>
        </>
    );
};
