import type { ReactNode } from "react";

interface PageHeaderProps {
    title: ReactNode;
    subtitle?: ReactNode;
    action?: ReactNode;
    className?: string;
}

export const PageHeader = ({ title, subtitle, action, className = "" }: PageHeaderProps) => (
    <header className={`mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${className}`}>
        <div className="min-w-0">
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-light">
                {title}
            </h1>
            {subtitle ? <p className="mt-1.5 text-sm text-helper">{subtitle}</p> : null}
        </div>
        {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
    </header>
);
