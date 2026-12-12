import { Link } from "react-router";
import type { RefObject } from "react";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";

import { HeaderNav } from "./HeaderNav";
import { NotificationsMenu } from "./NotificationsMenu";
import { UserMenu } from "./UserMenu";

import { BflowLogo } from "@/components/brand/BflowLogo";

interface HeaderProps {
    onOpenNav: () => void;
    menuButtonRef: RefObject<HTMLButtonElement | null>;
    isLoading?: boolean;
}

export const Header = ({ onOpenNav, menuButtonRef, isLoading = false }: HeaderProps) => {
    const { t } = useTranslation();
    return (
        <header role="banner" className="w-full px-4 py-2 text-light sm:px-6 lg:px-8">
            <div className="relative mx-auto flex min-h-12 w-full max-w-[1360px] items-center px-0 lg:px-2">
                <div className="flex min-w-0 items-center gap-3">
                    <button
                        type="button"
                        ref={menuButtonRef}
                        onClick={onOpenNav}
                        aria-label={t("a11y.openMenu")}
                        className="app-header-control flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors lg:hidden"
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    <Link to="/app/dashboard" aria-label="BFlow Studio" className="hidden shrink-0 lg:inline-flex">
                        <BflowLogo className="h-6 w-auto" />
                    </Link>
                </div>

                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                    <HeaderNav />
                </div>

                <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
                    {isLoading ? (
                        <div aria-hidden="true" className="flex items-center gap-3">
                            <span className="h-9 w-9 animate-pulse rounded-full bg-skeleton motion-reduce:animate-none" />
                            <span className="h-9 w-9 animate-pulse rounded-full bg-skeleton motion-reduce:animate-none" />
                        </div>
                    ) : (
                        <>
                            <NotificationsMenu />
                            <UserMenu />
                        </>
                    )}
                </div>
            </div>
        </header>
    );
};
