import { useTranslation } from "react-i18next";

import { dashboardCardClass } from "../utils/dashboardCard";

const Placeholder = ({ className = "" }: { className?: string }) => (
    <div aria-hidden="true" className={`animate-pulse motion-reduce:animate-none rounded-md bg-skeleton ${className}`} />
);

export const DashboardSkeleton = () => {
    const { t } = useTranslation();

    return (
        <div aria-label={t("a11y.loadingSession")} role="status" className="mx-auto flex w-full max-w-[1360px] flex-col gap-5 px-4 pb-14 pt-5 sm:px-6 lg:px-8">
            <div className="flex shrink-0 flex-col justify-between gap-4 pb-1 lg:flex-row lg:items-center">
                <div className="space-y-2">
                    <Placeholder className="h-8 w-56" />
                    <Placeholder className="h-4 w-72 max-w-full" />
                </div>
                <Placeholder className="h-10 w-36" />
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] lg:items-start">
                <div className="contents lg:order-1 lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
                    <section aria-hidden="true" className={`${dashboardCardClass} order-2`}>
                        <Placeholder className="h-4 w-32" />
                        <Placeholder className="mt-5 h-12 w-56" />
                        <div className="my-5 border-t border-white/[0.05]" />
                        <Placeholder className="h-3 w-28" />
                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Placeholder className="h-16" />
                            <Placeholder className="h-16" />
                        </div>
                    </section>

                    <section aria-hidden="true" className={`${dashboardCardClass} order-4`}>
                        <div className="flex items-center justify-between">
                            <Placeholder className="h-4 w-36" />
                            <Placeholder className="h-4 w-14" />
                        </div>
                        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                            <Placeholder className="h-10 flex-1" />
                            <Placeholder className="h-10 w-full sm:w-56" />
                        </div>
                        <div className="mt-2 divide-y divide-white/[0.05]">
                            {Array.from({ length: 5 }, (_, index) => (
                                <div key={index} className="flex items-center gap-3 py-3.5">
                                    <Placeholder className="h-10 w-10 shrink-0 rounded-full" />
                                    <div className="flex-1 space-y-2">
                                        <Placeholder className="h-3.5 w-32" />
                                        <Placeholder className="h-3 w-24" />
                                    </div>
                                    <Placeholder className="h-4 w-20" />
                                </div>
                            ))}
                        </div>
                    </section>
                </div>

                <div className="contents lg:order-2 lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
                    <section aria-hidden="true" className={`${dashboardCardClass} order-1`}>
                        <div className="flex items-center justify-between">
                            <Placeholder className="h-4 w-32" />
                            <Placeholder className="h-3 w-24" />
                        </div>
                        <Placeholder className="mt-4 h-9" />
                        <Placeholder className="mt-4 h-3 w-16" />
                        <Placeholder className="mt-2 h-11" />
                        <Placeholder className="mt-4 h-11" />
                    </section>

                    <section aria-hidden="true" className={`${dashboardCardClass} order-3`}>
                        <Placeholder className="h-4 w-24" />
                        <div className="mt-4 space-y-2">
                            <Placeholder className="h-14" />
                            <Placeholder className="h-14" />
                        </div>
                        <Placeholder className="mt-4 h-10" />
                    </section>
                </div>
            </div>
        </div>
    );
};
