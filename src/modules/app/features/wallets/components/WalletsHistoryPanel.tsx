import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import type { RefObject } from "react";

import { WalletsHistoryList } from "./WalletsHistoryList";

import type { Transaction } from "@/modules/app/interfaces/Transaction";

interface WalletsHistoryPanelProps {
    history: Transaction[];
    isLoading: boolean;
    actionsDisabled: boolean;
    skeletonCount: number;
    viewportRef: RefObject<HTMLDivElement | null>;
    onViewDetails: (transaction: Transaction) => void;
    onDuplicate: (transaction: Transaction) => void;
}

// Desktop sidebar history: header + a list sized to the available viewport
export const WalletsHistoryPanel = ({
    history,
    isLoading,
    actionsDisabled,
    skeletonCount,
    viewportRef,
    onViewDetails,
    onDuplicate,
}: WalletsHistoryPanelProps) => {
    const { t } = useTranslation();
    return (
        <>
            <div className="mb-4 flex items-center justify-between gap-3 px-1 pt-1">
                <h2 className="text-base font-semibold tracking-tight text-light">
                    {t("wallets.history")}
                </h2>
                <Link
                    to="/app/history"
                    className="text-sm font-medium text-primary transition-colors hover:opacity-80"
                >
                    {t("wallets.viewMore")}
                </Link>
            </div>
            <div ref={viewportRef} className="min-h-0 flex-1 overflow-hidden px-1 pb-1">
                <WalletsHistoryList
                    history={history}
                    isLoading={isLoading}
                    actionsDisabled={actionsDisabled}
                    skeletonCount={skeletonCount}
                    onViewDetails={onViewDetails}
                    onDuplicate={onDuplicate}
                />
            </div>
        </>
    );
};
