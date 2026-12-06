import type { ButtonHTMLAttributes, ReactNode } from "react";

interface BadgeProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
    selected?: boolean;
}

export const Badge = ({ children, selected = false, className = "", ...props }: BadgeProps) => (
    <button
        type="button"
        aria-pressed={selected}
        className={`rounded-full px-3 py-1.5 text-sm cursor-pointer border border-light-10 font-medium transition-colors ${selected ? "bg-surface text-light" : "bg-surface-hard text-helper hover:text-light"} ${className}`}
        {...props}
    >
        {children}
    </button>
);
