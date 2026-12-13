import { useId, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { NotificationsMenuItem } from "./NotificationsMenuItem";

import { useGetNotifications } from "../features/notifications/hooks/useGetNotifications";
import { useGetUnreadNotificationsCount } from "../features/notifications/hooks/useGetUnreadNotificationsCount";
import { useDropdown } from "../hooks/useDropdown";
import { sortByMostRecent } from "../utils/notificationsMenu";
import { useMutateNotifications } from "../features/notifications/hooks/useMutateNotifications";

import { CustomEmptyState } from "@/components/custom/CustomEmptyState";
import { SkeletonText } from "@/components/loaders/SkeletonText";
import { getApiErrorMessage } from "@/utils/api/apiMessage";

const SKELETON_ROWS = 3;
const MAX_BADGE_COUNT = 99;

export const NotificationsMenu = () => {
    const { t } = useTranslation();
    const { isOpen, toggle, containerRef, triggerRef } = useDropdown();
    const panelId = useId();
    const { markAsRead } = useMutateNotifications();

    const { data: notificationsResponse, isLoading } = useGetNotifications();
    const { data: unreadCountResponse } = useGetUnreadNotificationsCount();

    const notifications = useMemo(
        () => sortByMostRecent(notificationsResponse?.data ?? []),
        [notificationsResponse],
    );
    const unreadNotifications = notifications.filter((notification) => !notification.read);
    const unreadCount = unreadCountResponse?.data ?? unreadNotifications.length;
    const handleMarkAllAsRead = async () => {
        if (markAsRead.isPending || unreadNotifications.length === 0) {
            return;
        }
        try {
            await Promise.all(unreadNotifications.map(({ id }) => markAsRead.mutateAsync(id)));
        } catch (error) {
            toast.error(getApiErrorMessage(error, t("common.operationError")));
        }
    };

    return (
        <div ref={containerRef} className="sm:relative">
            <button
                ref={triggerRef}
                type="button"
                onClick={toggle}
                aria-label={t("a11y.notifications")}
                aria-expanded={isOpen}
                aria-controls={panelId}
                className="relative cursor-pointer rounded-full p-2 text-helper transition-colors hover:text-light"
            >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 ? (
                    <span className="absolute right-1 top-1 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
                        {unreadCount > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : unreadCount}
                    </span>
                ) : null}
            </button>

            <AnimatePresence>
                {isOpen ? (
                    <motion.div
                        id={panelId}
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className="fixed inset-x-4 top-18 z-50 flex origin-top-right flex-col rounded-xl border border-light-10 bg-surface shadow-custom sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
                    >
                        <div className="flex flex-col gap-3 px-4 py-3">
                            <div className="flex items-center justify-between gap-3">
                                <h2 className="text-sm font-semibold text-light">{t("notifications.title")}</h2>

                                {unreadNotifications.length > 0 ? (
                                    <button
                                        type="button"
                                        onClick={() => void handleMarkAllAsRead()}
                                        disabled={markAsRead.isPending}
                                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-primary-dark"
                                    >
                                        <CheckCheck className="h-3.5 w-3.5" />
                                        {markAsRead.isPending ? t("notifications.markingAllRead") : t("notifications.markAllRead")}
                                    </button>
                                ) : null}
                            </div>
                        </div>

                        <div className="max-h-[min(24rem,60dvh)] overflow-y-auto p-1.5">
                            {isLoading ? (
                                <div className="flex flex-col gap-1">
                                    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
                                        <div key={index} className="flex gap-3 px-3 py-2.5">
                                            <SkeletonText className="h-9 w-9 shrink-0 rounded-lg!" />
                                            <div className="flex flex-1 flex-col gap-2">
                                                <SkeletonText className="h-3.5 w-2/3" />
                                                <SkeletonText className="h-3 w-1/3" />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : unreadNotifications.length === 0 ? (
                                <CustomEmptyState
                                    Icon={CheckCheck}
                                    title={t("notifications.nothingPending")}
                                    description={t("notifications.nothingPendingHint")}
                                />
                            ) : (
                                <ul className="flex flex-col gap-0.5">
                                    {unreadNotifications.map((notification) => (
                                        <NotificationsMenuItem key={notification.id} notification={notification} />
                                    ))}
                                </ul>
                            )}
                        </div>
                    </motion.div>
                ) : null}
            </AnimatePresence>
        </div>
    );
};
