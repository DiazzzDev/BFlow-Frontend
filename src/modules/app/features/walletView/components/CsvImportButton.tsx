import { useRef } from "react";
import { FileUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

import { Button, type ButtonVariant } from "@/components/controls/Button";
import { useImportWalletCsv } from "../hooks/useImportWalletCsv";
import { getApiErrorMessage } from "@/utils/api/apiMessage";

const MAX_CSV_SIZE = 2 * 1024 * 1024;

interface CsvImportButtonProps {
    walletId: string;
    className?: string;
    variant?: ButtonVariant;
}

export const CsvImportButton = ({ walletId, className = "", variant = "outline" }: CsvImportButtonProps) => {
    const { t } = useTranslation();
    const inputRef = useRef<HTMLInputElement>(null);
    const importCsv = useImportWalletCsv();

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const input = event.currentTarget;
        const file = input.files?.[0];
        if (!file) {return;}

        if (!file.name.toLowerCase().endsWith(".csv")) {
            toast.error(t("walletView.csvInvalidType"));
            input.value = "";
            return;
        }
        if (file.size > MAX_CSV_SIZE) {
            toast.error(t("walletView.csvTooLarge"));
            input.value = "";
            return;
        }

        const promise = importCsv.mutateAsync({ walletId, file });
        toast.promise(promise, {
            loading: t("walletView.csvImporting"),
            success: (response) => t("walletView.csvImportComplete", {
                imported: response.data.successCount,
                failed: response.data.failureCount,
            }),
            error: (error) => getApiErrorMessage(error, t("walletView.csvImportError")),
        });
        void promise.finally(() => { input.value = ""; }).catch(() => undefined);
    };

    return (
        <>
            <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={handleFileChange}
                tabIndex={-1}
                aria-hidden="true"
            />
            <Button
                type="button"
                variant={variant}
                text={importCsv.isPending ? t("walletView.csvImporting") : t("walletView.csvUpload")}
                icon={<FileUp className="h-4 w-4" />}
                disabled={importCsv.isPending}
                onClick={() => inputRef.current?.click()}
                className={`h-10 shrink-0 px-3 @xl:w-auto ${className}`}
            />
        </>
    );
};
