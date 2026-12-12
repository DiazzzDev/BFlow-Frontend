import type { HTMLAttributes } from "react";

interface AppPageProps extends HTMLAttributes<HTMLElement> {}

export const AppPage = ({ className = "", ...props }: AppPageProps) => (
    <main
        className={`mx-auto min-h-full w-full max-w-[1360px] px-4 pb-14 pt-3 sm:px-6 sm:pt-3 lg:px-8 ${className}`}
        {...props}
    />
);
