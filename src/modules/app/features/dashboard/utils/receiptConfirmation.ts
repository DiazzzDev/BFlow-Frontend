import type { ConfirmReceiptPayload, Receipt } from "../dashboard.service";
import { formatLocalDateInput } from "@/utils/formatters/formatLocalDateInput";

export const getReceiptConfirmationPayload = (
    receipt: Receipt,
    fallbackTitle: string,
): ConfirmReceiptPayload => ({
    type: receipt.suggestedType === "INCOME" ? "INCOME" : "EXPENSE",
    title: receipt.suggestedTitle?.trim() || fallbackTitle,
    description: "",
    amount: receipt.suggestedAmount ?? 0,
    categoryId: receipt.suggestedCategoryId ?? "",
    date: receipt.suggestedDate ?? formatLocalDateInput(new Date()),
});
