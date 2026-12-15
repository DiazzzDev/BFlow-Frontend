import { Link, Outlet, useLocation, useMatches } from "react-router";

import { AuthBackground } from "./components/AuthBackground";
import { AuthFooter } from "./components/AuthFooter";
import { BflowLogo } from "@/components/brand/BflowLogo";
import { usePageMetadata } from "@/hooks/usePageMetadata";

interface AuthRouteHandle {
    hideAuthChrome?: boolean;
}

export const AuthLayout = () => {
    const { pathname } = useLocation();
    // Full-screen pages (OAuth callback) opt out of the header, footer and background
    const hideChrome = useMatches().some(
        ({ handle }) => (handle as AuthRouteHandle | undefined)?.hideAuthChrome,
    );
    const authMetadata: Record<string, { title: string; description: string }> = {
        "/auth/login": { title: "Iniciar sesión", description: "Inicia sesión en tu cuenta de BFlow Studio." },
        "/auth/register": { title: "Crear cuenta", description: "Crea tu cuenta de BFlow Studio para organizar tus finanzas." },
        "/auth/forgot-password": { title: "Recuperar contraseña", description: "Recupera el acceso a tu cuenta de BFlow Studio." },
        "/auth/reset-password": { title: "Restablecer contraseña", description: "Restablece la contraseña de tu cuenta de BFlow Studio." },
        "/auth/verify-account": { title: "Verificar cuenta", description: "Verifica tu cuenta de BFlow Studio para continuar." },
        "/auth/callback": { title: "Iniciando sesión", description: "Estamos iniciando tu sesión en BFlow Studio." },
    };

    usePageMetadata(authMetadata[pathname] ?? authMetadata["/auth/login"]);

    if (hideChrome) {
        return <Outlet />;
    }

    return (
        <div className="relative flex min-h-dvh flex-col overflow-hidden bg-surface-hard text-light">
            <AuthBackground />
            <header className="relative z-20 flex h-20 items-center px-6 sm:px-8 lg:px-12">
                <Link to="/" aria-label="BFlow" className="flex items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                    <BflowLogo className="h-7 w-auto" />
                </Link>
            </header>

            <main className="relative z-10 flex flex-1 items-center justify-center px-6 pb-12 pt-2 sm:px-8">
                <Outlet />
            </main>

            <AuthFooter />
        </div>
    );
};
