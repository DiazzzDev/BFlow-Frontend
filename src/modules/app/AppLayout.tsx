import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation } from "react-router";

import { Header } from "./components/Header.tsx";
import { Navbar } from "./components/Navbar.tsx";
import { usePrefetchNotifications } from "./features/notifications/hooks/usePrefetchNotifications.ts";
import { useAuthStore } from "@/auth/authStore.ts";
import { AccountPendingDeletion } from "@/auth/components/AccountPendingDeletion.tsx";
import { usePageMetadata } from "@/hooks/usePageMetadata";
import { DashboardSkeleton } from "./features/dashboard/components/DashboardSkeleton";

interface AppLayoutProps {
    isLoading?: boolean;
}

export const AppLayout = ({ isLoading = false }: AppLayoutProps) => {
    const [isNavOpen, setIsNavOpen] = useState(false);
    const menuTriggerRef = useRef<HTMLButtonElement>(null);
    const wasNavOpen = useRef(false);
    const { pathname } = useLocation();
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

    const pageMetadata = useMemo((): { title: string; description: string } => {
        const walletMatch = pathname.match(/^\/app\/wallets\/([^/]+)/);

        if (walletMatch) {
            const wallet = user?.wallets.find((item) => item.id === walletMatch[1]);
            return {
                title: wallet?.name ? `${wallet.name} · Billetera` : "Detalle de billetera",
                description: "Consulta movimientos, integrantes y configuración de esta billetera en BFlow Studio.",
            };
        }

        if (pathname.startsWith("/app/budgets/")) {
            return {
                title: "Detalle de presupuesto",
                description: "Revisa el progreso, movimientos y límites de este presupuesto en BFlow Studio.",
            };
        }

        const metadataByPath: Record<string, { title: string; description: string }> = {
            "/app/dashboard": {
                title: "Resumen financiero",
                description: "Consulta el balance, la actividad reciente y el estado de tus presupuestos en BFlow Studio.",
            },
            "/app/wallets": {
                title: "Mis billeteras",
                description: "Administra tus billeteras personales y compartidas en BFlow Studio.",
            },
            "/app/history": {
                title: "Historial de movimientos",
                description: "Explora y filtra los ingresos, gastos y transferencias de tus billeteras.",
            },
            "/app/budgets": {
                title: "Presupuestos",
                description: "Crea y supervisa presupuestos para mantener el control de tus gastos.",
            },
            "/app/settings": {
                title: "Configuración",
                description: "Administra tu cuenta, preferencias, categorías y suscripción de BFlow Studio.",
            },
        };

        return metadataByPath[pathname] ?? metadataByPath["/app/dashboard"];
    }, [pathname, user?.wallets]);

    usePageMetadata({
        ...pageMetadata,
        noIndex: true,
    });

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
