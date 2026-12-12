import type { ReactNode } from "react";

interface ModalActionFooterProps {
    children: ReactNode;
    showDivider?: boolean;
}

export const ModalActionFooter = ({ children, showDivider = true }: ModalActionFooterProps) => (
    <footer className={`-mx-5 -mb-6 mt-1 flex items-center justify-end bg-surface-dark px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6 ${showDivider ? "border-t border-light-10" : ""}`}>
        {children}
    </footer>
);
