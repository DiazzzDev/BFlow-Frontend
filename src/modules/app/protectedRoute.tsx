import { Navigate, Outlet } from "react-router";

import { AccountPendingDeletion } from "@/auth/components/AccountPendingDeletion";
import { AppLayout } from "./AppLayout";
import { useAuthStore } from "@/auth/authStore";

/**
 * Rutas privadas de /app. Espera el bootstrap y exige sesión reconciliada.
 */
export const ProtectedRoute = () => {
    const authStatus = useAuthStore((state) => state.authStatus);
    const isPendingDeletion = useAuthStore((state) => state.user?.status === "DELETED");

    if (authStatus === "checking") {
        return <AppLayout isLoading />;
    }

    if (authStatus !== "authenticated") {
        return <Navigate to="/auth/login" replace />;
    }

    if (isPendingDeletion) {
        return <AccountPendingDeletion />;
    }

    return <Outlet />;
};
