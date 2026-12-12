import { ChevronLeft, CircleDollarSign, PanelRightOpen, Settings, UsersRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { SkeletonText } from "@/components/loaders/SkeletonText";
import { AmountDisplay } from "@/modules/app/features/dashboard/components/AmountDisplay";

interface WalletViewHeaderProps {
    name?: string;
    balance?: number;
    currency?: string;
    isLoading: boolean;
    showInfoControls?: boolean;
    onOpenMembers: () => void;
    onOpenSettings: () => void;
    onOpenPayments: () => void;
    onOpenMobileInfo: () => void;
}

export const WalletViewHeader = ({
    name,
    balance = 0,
    currency,
    isLoading,
    showInfoControls = true,
    onOpenMembers,
    onOpenSettings,
    onOpenPayments,
    onOpenMobileInfo,
}: WalletViewHeaderProps) => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    return (
        <div className="mb-6 flex flex-col gap-3 @md:flex-row @md:items-center @md:justify-between">
            <div className="flex min-w-0 items-start gap-2">
                <button
                    type="button"
                    aria-label="Volver a billeteras"
                    title="Volver a billeteras"
                    onClick={() => { void navigate("/app/wallets") }}
                    className="mt-0.5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-helper transition-colors hover:bg-light-10 hover:text-light active:scale-95"
                >
                    <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                    {isLoading ? (
                        <div className="space-y-2">
                            <SkeletonText className="h-4 w-32" />
                            <SkeletonText className="h-11 w-48" />
                        </div>
                    ) : (
                        <>
                            <h1 className="truncate text-sm font-medium text-helper">
                                {name ?? t("walletView.wallet")}
                            </h1>
                            <AmountDisplay
                                amount={balance}
                                currency={currency ?? "USD"}
                                numberClassName="text-4xl sm:text-5xl"
                                className="text-light"
                                decimalClassName="text-light-75"
                                rollDistance={3}
                            />
                        </>
                    )}
                </div>
            </div>

            {showInfoControls ? (
                <>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onOpenSettings}
                            aria-label={t("walletView.settings")}
                            title={t("walletView.settings")}
                            className="group flex h-10 w-10 cursor-pointer items-center justify-center gap-0 overflow-hidden rounded-full border border-light-10 p-0 text-helper transition-[width,gap,background-color,color,border-radius] duration-200 hover:w-28 hover:gap-2 hover:rounded-xl hover:bg-light-5 hover:text-light focus-visible:w-28 focus-visible:gap-2 focus-visible:rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        >
                            <Settings className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:rotate-90 group-focus-visible:rotate-90" />
                            <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs opacity-0 transition-[max-width,opacity] duration-200 group-hover:max-w-16 group-hover:opacity-100 group-focus-visible:max-w-16 group-focus-visible:opacity-100">{t("walletView.settings")}</span>
                        </button>

                        <button
                            type="button"
                            onClick={onOpenMembers}
                            aria-label={t("walletView.members")}
                            title={t("walletView.members")}
                            className="group flex h-10 w-10 cursor-pointer items-center justify-center gap-0 overflow-hidden rounded-full border border-light-10 p-0 text-helper transition-[width,gap,background-color,color,border-radius] duration-200 hover:w-32 hover:gap-2 hover:rounded-xl hover:bg-light-5 hover:text-light focus-visible:w-32 focus-visible:gap-2 focus-visible:rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        >
                            <UsersRound className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110 group-focus-visible:scale-110" />
                            <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs opacity-0 transition-[max-width,opacity] duration-200 group-hover:max-w-20 group-hover:opacity-100 group-focus-visible:max-w-20 group-focus-visible:opacity-100">{t("walletView.members")}</span>
                        </button>

                        <button
                            type="button"
                            onClick={onOpenPayments}
                            aria-label={t("walletView.paymentHistory")}
                            title={t("walletView.paymentHistory")}
                            className="group flex h-10 w-10 cursor-pointer items-center justify-center gap-0 overflow-hidden rounded-full border border-light-10 p-0 text-helper transition-[width,gap,background-color,color,border-radius] duration-200 hover:w-36 hover:gap-2 hover:rounded-xl hover:bg-light-5 hover:text-light focus-visible:w-36 focus-visible:gap-2 focus-visible:rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                        >
                            <CircleDollarSign className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110 group-focus-visible:scale-110" />
                            <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs opacity-0 transition-[max-width,opacity] duration-200 group-hover:max-w-24 group-hover:opacity-100 group-focus-visible:max-w-24 group-focus-visible:opacity-100">{t("walletView.paymentHistory")}</span>
                        </button>

                        <button
                            type="button"
                            onClick={onOpenMobileInfo}
                            aria-label={t("walletView.viewInfo")}
                            title={t("walletView.viewInfo")}
                            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-light-10 text-helper transition-colors hover:bg-light-5 hover:text-light @3xl:hidden"
                        >
                            <PanelRightOpen className="h-4 w-4" />
                        </button>

                    </div>
                </>
            ) : null}
        </div>
    );
};
