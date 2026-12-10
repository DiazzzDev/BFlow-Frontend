import { useEffect } from "react";

import { bootstrapAuth } from "@/auth/services/bootstrapAuth";

interface Props {
    children: React.ReactNode;
}

export const AuthProvider = ({ children }: Props) => {
    useEffect(() => {
        const controller = new AbortController();

        void bootstrapAuth({ signal: controller.signal });

        const onStorage = (event: StorageEvent) => {
            if (event.key === "bflow.oidc.tokens") {
                void bootstrapAuth();
            }
        };
        window.addEventListener("storage", onStorage);

        return () => {
            controller.abort();
            window.removeEventListener("storage", onStorage);
        };
    }, []);

    return children;
};
