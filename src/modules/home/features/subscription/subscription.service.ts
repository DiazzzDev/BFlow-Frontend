import { apiRequest, type ApiResponse } from "@/utils/api";
import { config } from "@/config/config";
import { buildWompiCheckoutRequest } from "./utils";

const checkoutUrl = `${config.API_BASE_URL}/api/v1/subscriptions/checkout`;

type CheckoutResponse = {
    subscriptionId: string;
    checkoutUrl: string;
};

type CurrentSubscription = {
    status: "PENDING_ACTIVATION" | "ACTIVE" | "EXPIRED" | "CANCELED" | "PAST_DUE";
    planCode: string;
    planName: string;
    billingAmount: number;
    billingPeriod: "MONTHLY" | "YEARLY";
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
    cancelAtPeriodEnd: boolean;
};

export const createWompiCheckout = async (planId: string) => {
    return await apiRequest<ApiResponse<CheckoutResponse>>(
        checkoutUrl,
        buildWompiCheckoutRequest(planId),
        "Error al generar el pago",
    );
};

export const getCurrentSubscription = async () => {
    return await apiRequest<ApiResponse<CurrentSubscription>>(
        `${config.API_BASE_URL}/api/v1/subscriptions/current`,
        { headers: { "Content-Type": "application/json" }, method: "GET" },
        "Error al consultar la suscripción",
    );
};

