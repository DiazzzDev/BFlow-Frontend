import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

interface AddWalletCardProps {
    onCreate: () => void;
}

export const AddWalletCard = ({ onCreate }: AddWalletCardProps) => {
    const { t } = useTranslation();

    return (
        <button
            type="button"
            onClick={onCreate}
            className="group flex h-full w-full min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/15 p-4 text-center transition-colors hover:border-primary/40 hover:bg-white/[0.02] focus-visible:outline-2 focus-visible:outline-primary"
        >
            <span className="flex size-10 items-center justify-center rounded-full bg-white/5 text-helper transition-colors group-hover:bg-primary/15 group-hover:text-primary">
                <Plus size={20} aria-hidden="true" />
            </span>
            <span>
                <span className="block text-sm font-semibold text-light">{t("dashboard.addWalletTitle")}</span>
                <span className="mt-1 block text-xs text-helper">{t("dashboard.addWalletDescription")}</span>
            </span>
        </button>
    );
};
