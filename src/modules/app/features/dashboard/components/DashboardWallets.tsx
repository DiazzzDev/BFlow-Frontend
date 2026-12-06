import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useGetWallets } from "../../wallets/hooks/useGetWallets";
import { useMutateWallets } from "../../wallets/hooks/useMutateWallets";
import { formatCurrency } from "@/utils/formatters/formatCurrency";

export const DashboardWallets = () => {
    const { t } = useTranslation();
    const { data, isLoading } = useGetWallets("MINE", "", 0, 50);
    const { makeDefaultWallet } = useMutateWallets();
    const wallets = data?.data.content ?? [];

    if (isLoading || wallets.length < 2) { return null; }

    return (
        <section className="mt-1">
            <div className="mb-3 flex items-center gap-3">
                <h2 className="text-base font-semibold text-light">{t("dashboard.myWallets")}</h2>
                <a href="/app/wallets" className="text-sm font-medium text-primary hover:underline">{t("dashboard.viewWallets")}</a>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
                {wallets.map((wallet) => {
                    const isDefault = Boolean(wallet.defaultWallet);
                    const canSetDefault = wallet.role.toUpperCase() === "OWNER";
                    return (
                        <article key={wallet.id} className={`min-w-64 flex-1 rounded-2xl border p-4 ${isDefault ? "border-primary" : "border-light-10"} bg-surface-hard`}>
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0"><h3 className="truncate font-semibold text-light">{wallet.name}</h3><p className="truncate text-xs text-helper">{wallet.description || t("dashboard.walletDescriptionFallback")}</p></div>
                                <button type="button" disabled={isDefault || !canSetDefault || makeDefaultWallet.isPending} onClick={() => makeDefaultWallet.mutate(wallet.id)} aria-label={t("dashboard.setDefaultWallet", { name: wallet.name })} aria-pressed={isDefault} className={`rounded-lg border p-2 transition-colors disabled:cursor-default ${isDefault ? "border-primary bg-primary-15 text-primary" : "border-light-10 text-helper hover:border-primary hover:text-primary"}`}><Star className="size-4" fill={isDefault ? "currentColor" : "none"} /></button>
                            </div>
                            <p className="mt-4 text-2xl font-bold text-light">{formatCurrency(wallet.balance, wallet.currency)}</p>
                            <div className="mt-3 grid grid-cols-3 border-t border-light-10 pt-3 text-xs">
                                <div><span className="block text-helper">{t("dashboard.currency")}</span><b className="text-light">{wallet.currency}</b></div>
                                <div><span className="block text-helper">{t("dashboard.role")}</span><b className="text-light">{wallet.role.toUpperCase() === "OWNER" ? t("dashboard.walletOwnerRole") : t("dashboard.walletMemberRole")}</b></div>
                                <div><span className="block text-helper">{t("dashboard.members")}</span><b className="text-light">{wallet.memberCount ?? 1}</b></div>
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
};
