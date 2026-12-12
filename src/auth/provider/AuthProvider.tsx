import { useEffect } from "react";

import { bootstrapAuth } from "@/auth/services/bootstrapAuth";
import { clearStoredCognitoTokens } from "@/auth/cognito/oidc";
import { useAuthStore } from "@/auth/authStore";

interface Props {
    children: React.ReactNode;
}

export const AuthProvider = ({ children }: Props) => {
    useEffect(() => {
        const controller = new AbortController();

        void bootstrapAuth({ signal: controller.signal });

        const authChannel = typeof BroadcastChannel !== "undefined"
            ? new BroadcastChannel("bflow-auth-session")
            : null;
        const onSessionChange = (event: MessageEvent<string>) => {
            if (event.data === "signed-out") {
                clearStoredCognitoTokens();
                useAuthStore.getState().clearSession();
                return;
            }
            void bootstrapAuth();
        };
        authChannel?.addEventListener("message", onSessionChange);

        return () => {
            controller.abort();
            authChannel?.removeEventListener("message", onSessionChange);
            authChannel?.close();
        };
    }, []);

    return children;
};
