import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

import {
    WalletViewSidebar,
    type WalletViewSidebarProps,
} from "../WalletViewSidebar";


interface WalletInfoPanelProps {
    isDesktopOpen: boolean;
    isMobileOpen: boolean;
    onCloseMobile: () => void;
    onSchedule: () => void;
    sidebarProps: Omit<WalletViewSidebarProps, "className" | "onSchedule">;
}

export const WalletInfoPanel = ({
    isDesktopOpen,
    isMobileOpen,
    onCloseMobile,
    onSchedule,
    sidebarProps,
}: WalletInfoPanelProps) => {
    const { t } = useTranslation();
    // Lock body scroll while the mobile info drawer is open
    useEffect(() => {
        if (!isMobileOpen) {
            return;
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        return () => {
            document.body.style.overflow = previousOverflow;
        };
    }, [isMobileOpen]);

    // Close the mobile drawer first so it does not sit over the schedule modal
    const handleSchedule = () => {
        onCloseMobile();
        onSchedule();
    };

    return (
        <>
            <AnimatePresence initial={false}>
                {isDesktopOpen && (
                    <motion.div
                        key="wallet-info-panel"
                        initial={{ width: 0, opacity: 0, x: 16 }}
                        animate={{ width: 352, opacity: 1, x: 0 }}
                        exit={{ width: 0, opacity: 0, x: 16 }}
                        transition={{ type: "spring", stiffness: 320, damping: 32 }}
                        className="hidden min-h-0 shrink-0 overflow-hidden @3xl:block"
                    >
                        <WalletViewSidebar
                            {...sidebarProps}
                            onSchedule={handleSchedule}
                            className="h-full w-88"
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            <button
                type="button"
                aria-label={t("walletView.closeInformation")}
                aria-hidden={!isMobileOpen}
                inert={!isMobileOpen}
                onClick={onCloseMobile}
                className={`fixed inset-0 z-40 bg-surface-hard/70 transition-opacity @3xl:hidden ${
                    isMobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
                }`}
            />
            <div
                aria-hidden={!isMobileOpen}
                inert={!isMobileOpen}
                className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-sm flex-col bg-surface [background-image:var(--surface-gradient)] transition-transform duration-300 ease-out @3xl:hidden ${
                    isMobileOpen ? "translate-x-0" : "translate-x-full"
                }`}
            >
                <div className="flex justify-end border-b border-light-10 px-4 py-3">
                    <button
                        type="button"
                        onClick={onCloseMobile}
                        aria-label={t("walletView.closeInformation")}
                        className="cursor-pointer rounded-lg p-1.5 text-helper transition-colors hover:bg-light-5 hover:text-light"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto">
                    <WalletViewSidebar
                        {...sidebarProps}
                        onSchedule={handleSchedule}
                        className="min-h-full"
                    />
                </div>
            </div>
        </>
    );
};
