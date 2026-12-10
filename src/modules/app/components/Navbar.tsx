import { useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import {
    ChartBarIcon,
    History,
    LayoutDashboard,
    Settings,
    Wallet,
    X,
} from "lucide-react";


import { BflowLogo } from "@/components/brand/BflowLogo";

const DESKTOP_MEDIA_QUERY = "(min-width: 64rem)";

interface NavbarProps {
    isOpen: boolean;
    onClose: () => void;
}

export const Navbar = ({ isOpen, onClose }: NavbarProps) => {
    const { t } = useTranslation();
    const { pathname } = useLocation();
    const sidebarRef = useRef<HTMLElement>(null);

    useEffect(() => {
        onClose();
        // Close drawer on route change only; parent onClose is an inline callback
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pathname]);

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                onClose();
                return;
            }

            if (event.key === "Tab") {
                const focusable = sidebarRef.current?.querySelectorAll<HTMLElement>(
                    'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])',
                );
                if (!focusable?.length) {
                    return;
                }
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };
        sidebarRef.current?.querySelector<HTMLElement>("nav a")?.focus();
        document.addEventListener("keydown", handleKeyDown);

        // The drawer is hidden from lg up, so it must not keep the body scroll locked there
        const desktopQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
        const handleDesktopChange = (event: MediaQueryListEvent) => {
            if (event.matches) {
                onClose();
            }
        };
        desktopQuery.addEventListener("change", handleDesktopChange);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
            desktopQuery.removeEventListener("change", handleDesktopChange);
        };
    }, [isOpen, onClose]);

    const linkClassName = ({ isActive }: { isActive: boolean }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-light transition-colors duration-150 ${isActive ? "bg-secondary font-medium" : "font-normal hover:bg-light-5"
        }`;

    return (
        <>
            <button
                type="button"
                aria-label={t("a11y.closeMenu")}
                aria-hidden={!isOpen}
                tabIndex={isOpen ? 0 : -1}
                disabled={!isOpen}
                onClick={onClose}
                className={`fixed inset-0 z-40 bg-surface-hard/70 transition-opacity lg:hidden ${isOpen ? "opacity-100" : "pointer-events-none opacity-0"
                    }`}
            />

            <aside
                ref={sidebarRef}
                role={isOpen ? "dialog" : undefined}
                aria-modal={isOpen ? true : undefined}
                aria-label={isOpen ? t("a11y.mainNavigation") : undefined}
                aria-hidden={!isOpen}
                inert={!isOpen}
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-light-10 bg-surface px-3 py-6 transition-transform duration-300 ease-out lg:hidden ${isOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                <div className="mb-8 flex items-start justify-between gap-3 px-3">
                    <div>
                        <BflowLogo alt="BFlow Studio" className="h-5 w-5" />
                        <p className="mt-0.5 text-sm text-helper">{t("nav.financeTool")}</p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t("a11y.closeMenu")}
                        className="rounded-lg p-1.5 text-helper transition-colors hover:bg-light-5 hover:text-light cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <nav aria-label={t("a11y.mainNavigation")} className="flex flex-1 flex-col gap-1">
                    <NavLink to="/app/dashboard" className={linkClassName}>
                        <span className="shrink-0">
                            <LayoutDashboard size={17} />
                        </span>
                        {t("nav.dashboard")}
                    </NavLink>

                    <NavLink to="/app/wallets" className={linkClassName}>
                        <span className="shrink-0">
                            <Wallet size={17} />
                        </span>
                        {t("nav.wallets")}
                    </NavLink>

                    <NavLink to="/app/history" className={linkClassName}>
                        <span className="shrink-0">
                            <History size={17} />
                        </span>
                        {t("nav.history")}
                    </NavLink>

                    <NavLink to="/app/budgets" className={linkClassName}>
                        <span className="shrink-0">
                            <ChartBarIcon size={17} />
                        </span>
                        {t("nav.budgets")}
                    </NavLink>
                </nav>

                <div className="mt-auto">
                    <NavLink to="/app/settings" className={linkClassName}>
                        <span className="shrink-0">
                            <Settings size={17} />
                        </span>
                        {t("nav.settings")}
                    </NavLink>
                </div>
            </aside>
        </>
    );
};
