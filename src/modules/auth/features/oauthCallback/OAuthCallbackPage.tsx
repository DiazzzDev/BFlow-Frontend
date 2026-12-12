import { useEffect, useState } from "react";

import { useOAuthCallback } from "./hooks/useOAuthCallback";

import { AppLayout } from "@/modules/app/AppLayout";

export const OAuthCallbackPage = () => {
    // Kick off OAuth session sync on mount
    useOAuthCallback();
    const [showAppShell, setShowAppShell] = useState(false);

    useEffect(() => {
        const timer = window.setTimeout(() => setShowAppShell(true), 250);

        return () => window.clearTimeout(timer);
    }, []);

    return showAppShell ? <AppLayout isLoading /> : <div aria-hidden="true" className="fixed inset-0 bg-surface-hard" />;
};
