export type UpsellVariantId = "trial-7d" | "start-now" | "control" | "loss" | "social";

export interface UpsellVariant {
    id: UpsellVariantId;
}

export const UPSELL_VARIANTS: UpsellVariant[] = [
    { id: "trial-7d" },
    { id: "start-now" },
    { id: "control" },
    { id: "loss" },
    { id: "social" },
];

/** The same signed-in user sees a stable message on every visit. */
export const pickVariant = (userId: string): UpsellVariant => {
    let hash = 0;
    for (let index = 0; index < userId.length; index += 1) {
        hash = (hash * 31 + userId.charCodeAt(index)) | 0;
    }

    return UPSELL_VARIANTS[(hash >>> 0) % UPSELL_VARIANTS.length];
};
