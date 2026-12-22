import { Outlet, useLocation } from "react-router";

import { LandingNavbar } from "./components/LandingNavbar";
import { LandingFooter } from "./components/LandingFooter";
import { useLandingHashScroll } from "./hooks/useLandingHashScroll";
import { usePageMetadata } from "@/hooks/usePageMetadata";

const publicPageMetadata: Record<string, { title: string; description: string; noIndex?: boolean }> = {
    "/": {
        title: "Finanzas personales y compartidas",
        description: "Organiza tus finanzas personales y compartidas, presupuestos, billeteras y movimientos recurrentes con BFlow Studio.",
    },
    "/contact": {
        title: "Contacto",
        description: "Contacta al equipo de BFlow Studio para recibir ayuda con la plataforma de finanzas personales y compartidas.",
    },
    "/docs": {
        title: "Documentación",
        description: "Guías para organizar tus billeteras, presupuestos, transacciones y finanzas compartidas con BFlow Studio.",
    },
    "/terms": {
        title: "Términos y condiciones",
        description: "Consulta los términos y condiciones de uso de BFlow Studio.",
    },
    "/privacy": {
        title: "Política de privacidad",
        description: "Conoce cómo BFlow Studio recopila, usa y protege tu información personal.",
    },
    "/cookies": {
        title: "Política de cookies",
        description: "Información sobre las cookies y tecnologías de seguimiento que utiliza BFlow Studio.",
    },
    "/plan-details": {
        title: "Detalles del plan",
        description: "Revisa los detalles de tu plan de BFlow Studio.",
        noIndex: true,
    },
    "/billing/success": {
        title: "Confirmación de suscripción",
        description: "Estamos confirmando tu suscripción de BFlow Studio.",
        noIndex: true,
    },
};

export const LandingLayout = () => {
    const { pathname } = useLocation();
    useLandingHashScroll();
    usePageMetadata(
        pathname.startsWith("/docs/")
            ? publicPageMetadata["/docs"]
            : (publicPageMetadata[pathname] ?? publicPageMetadata["/"]),
    );

    return (
        <div className="flex flex-col min-h-screen bg-surface-hard text-light">
            <LandingNavbar />
            <div className="w-full flex-1">
                <Outlet />
            </div>
            <LandingFooter />
        </div>
    );
};
