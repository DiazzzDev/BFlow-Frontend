import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router";

import { Header } from "./components/Header.tsx";
import { Navbar } from "./components/Navbar.tsx";
import { usePrefetchNotifications } from "./features/notifications/hooks/usePrefetchNotifications.ts";
import { useAuthStore } from "@/auth/authStore.ts";
import { AccountPendingDeletion } from "@/auth/components/AccountPendingDeletion.tsx";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useTranslation } from "react-i18next";
import { DashboardSkeleton } from "./features/dashboard/components/DashboardSkeleton";

interface AppLayoutProps {
    isLoading?: boolean;
}

export const AppLayout = ({ isLoading = false }: AppLayoutProps) => {
    const [isNavOpen, setIsNavOpen] = useState(false);
    const menuTriggerRef = useRef<HTMLButtonElement>(null);
    const wasNavOpen = useRef(false);
    const { pathname } = useLocation();
    const { t } = useTranslation();
    const { user, authStatus } = useAuthStore();
    const closeNav = useCallback(() => setIsNavOpen(false), []);
    // Prefetch list + unread count for the whole authenticated shell
    usePrefetchNotifications(!isLoading && authStatus === "authenticated");

    const isPendingDeletion = user?.status === "PENDING_DELETION";

    useEffect(() => {
        if (wasNavOpen.current && !isNavOpen) {
            menuTriggerRef.current?.focus();
        }
        wasNavOpen.current = isNavOpen;
    }, [isNavOpen]);

    const documentTitle = useMemo((): string => {
        const walletMatch = pathname.match(/^\/app\/wallets\/([^/]+)/);

        if (walletMatch) {
            const wallet = user?.wallets.find((item) => item.id === walletMatch[1]);
            return wallet?.name || String(t("breadcrumbs.wallets"));
        }

        if (pathname.startsWith("/app/budgets/")) {
            return String(t("breadcrumbs.budgets"));
        }

        const pageTitleKeys: Record<string, "breadcrumbs.dashboard" | "breadcrumbs.wallets" | "breadcrumbs.history" | "breadcrumbs.budgets" | "breadcrumbs.settings"> = {
            "/app/dashboard": "breadcrumbs.dashboard",
            "/app/wallets": "breadcrumbs.wallets",
            "/app/history": "breadcrumbs.history",
            "/app/budgets": "breadcrumbs.budgets",
            "/app/settings": "breadcrumbs.settings",
        };

        return String(t(pageTitleKeys[pathname] ?? "breadcrumbs.dashboard"));
    }, [pathname, t, user?.wallets]);

    useDocumentTitle(documentTitle);

    return (
        <div className="app-shell flex h-dvh overflow-hidden">
            <Navbar isOpen={isNavOpen} onClose={closeNav} />
            <section className="flex min-w-0 flex-1 flex-col">
                <Header menuButtonRef={menuTriggerRef} onOpenNav={() => setIsNavOpen(true)} isLoading={isLoading} />
                <div className="@container flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
                    {isLoading ? <DashboardSkeleton /> : <Outlet />}
                </div>
            </section>
            {!isLoading && isPendingDeletion && (
                <AccountPendingDeletion />
            )}
        </div>
    );
};
