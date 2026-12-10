import { useEffect, useRef } from "react";
import { Navigate, Outlet, useSearchParams } from "react-router";

import { AuthLoadingScreen } from "@/auth/components/AuthLoadingScreen";
import { beginAuthorization, shouldProbeManagedLoginSession } from "@/auth/cognito/oidc";
import { useAuthStore } from "@/auth/authStore";
import { bootstrapAuth } from "@/auth/services/bootstrapAuth";
import { getPostLoginPath } from "@/modules/auth/utils/postLoginRedirect";

/**
 * Rutas públicas de auth (login/register).
 * Si ya hay sesión Cognito + perfil, manda a la app.
 */
export const GuestRoute = () => {
    const authStatus = useAuthStore((state) => state.authStatus);
    const [searchParams] = useSearchParams();
    const startedSsoProbe = useRef(false);

    useEffect(() => {
        if (authStatus !== "not-authenticated" || startedSsoProbe.current) {return;}
        startedSsoProbe.current = true;
        void bootstrapAuth().then(async () => {
            if (useAuthStore.getState().authStatus !== "not-authenticated" || !shouldProbeManagedLoginSession()) {
                return;
            }
            useAuthStore.getState().setChecking();
            try {
                await beginAuthorization(undefined, { silent: true });
            } catch {
                useAuthStore.getState().clearSession();
            }
        });
    }, [authStatus]);

    if (authStatus === "checking") {
        return <AuthLoadingScreen />;
    }

    if (authStatus === "authenticated") {
        return <Navigate to={getPostLoginPath(searchParams.get("plan"))} replace />;
    }

    return <Outlet />;
};
