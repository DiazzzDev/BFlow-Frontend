export const formatCurrency = (
    amount: number,
    currency: string | null = "USD",
): string => {
    const normalizedCurrency = currency ?? "USD";

    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: normalizedCurrency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(amount);
};
