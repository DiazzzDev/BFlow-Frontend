import type { Notification } from "../features/notifications/interfaces/Notification";
import { getNotificationTypeStyle } from "../utils/notificationsMenu";

import { formatterDynamicDate } from "@/utils/formatters/formatDynamicDate";

interface NotificationsMenuItemProps {
    notification: Notification;
}

export const NotificationsMenuItem = ({ notification }: NotificationsMenuItemProps) => {
    const { icon: Icon, iconClassName } = getNotificationTypeStyle(notification.type);
    const isUnread = !notification.read;

    return (
        <li>
            <div
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${isUnread ? "hover:bg-light-5" : ""}`}
            >
                <span
                    className={`relative self-start mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-light-10 bg-surface-hard ${iconClassName}`}
                >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {isUnread ? (
                        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-primary" />
                    ) : null}
                </span>

                <span className="min-w-0 flex-1">
                    <span className={`block text-sm font-medium ${isUnread ? "text-light" : "text-helper"}`}>
                        {notification.title}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-helper">{notification.message}</span>
                    <span className="mt-1 block text-[11px] text-placeholder">
                        {formatterDynamicDate(notification.createdAt)}
                    </span>
                </span>
            </div>
        </li>
    );
};
