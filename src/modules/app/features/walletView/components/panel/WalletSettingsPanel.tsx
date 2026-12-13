import { useEffect, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import {
    AlertTriangle,
    Building2,
    Calendar,
    Clock,
    Info,
    Save,
    ShieldCheck,
    Trash2,
    Users,
    Wallet,
    ArrowLeftRight,
    CircleDollarSign,
    Check,
    X,
} from "lucide-react";

import { useMutateWallets } from "../../../wallets/hooks/useMutateWallets";
import { useGetWalletDetails } from "../../hooks/useGetWalletDetails";
import { isOwnerRole, roleLabel } from "../../utils/walletRole";

import type { Wallet as WalletType } from "@/modules/app/interfaces/Wallet";
import { Input } from "@/components/controls/Input";
import { Label } from "@/components/controls/Label";
import { Textarea } from "@/components/controls/Textarea";
import { SkeletonText } from "@/components/loaders/SkeletonText";
import { formatCurrency } from "@/utils/formatters/formatCurrency";
import { formatterDynamicDate } from "@/utils/formatters/formatDynamicDate";
import { getApiErrorMessage, getApiMessage } from "@/utils/api/apiMessage";

const createSettingsSchema = (t: TFunction) => z.object({
    name: z.string().min(1, t("validation.nameRequired")),
    description: z.string().min(1, t("validation.descriptionRequired")),
});

type SettingsFormValues = z.infer<ReturnType<typeof createSettingsSchema>>;

interface WalletSettingsPanelProps {
    wallet?: WalletType;
    isLoading: boolean;
    onDeleteWallet: () => void;
}

const InfoRow = ({
    icon,
    label,
    value,
}: {
    icon: ReactNode;
    label: string;
    value: string;
}) => (
    <div className="flex items-center justify-between gap-3 border-b border-light-10 py-3 last:border-b-0">
        <div className="flex min-w-0 items-center gap-2.5 text-helper">
            <span className="shrink-0">{icon}</span>
            <span className="truncate text-sm">{label}</span>
        </div>
        <span className="shrink-0 text-sm font-medium text-light">{value}</span>
    </div>
);

export const WalletSettingsPanel = ({
    wallet,
    isLoading,
    onDeleteWallet,
}: WalletSettingsPanelProps) => {
    const { t } = useTranslation();
    const settingsSchema = createSettingsSchema(t);
    // Update mutation + wallet info stats (transaction count, etc.)
    const { updateWallet, updateOpeningBalance } = useMutateWallets();
    const { data: walletDetailsResponse } = useGetWalletDetails(wallet?.id ?? "");
    const transactionsCount = walletDetailsResponse?.data.transactions ?? 0;
    const [editingInitialValue, setEditingInitialValue] = useState(false);
    const [initialValueInput, setInitialValueInput] = useState("");

    // Owner can edit; members see a read-only form
    const isOwner = isOwnerRole(wallet?.role);
    const initialValue = walletDetailsResponse?.data.initialValue ?? wallet?.initialValue ?? 0;
    const canSetInitialValue = isOwner && transactionsCount === 0 && initialValue === 0;

    const saveInitialValue = async () => {
        if (!wallet) {return;}
        const value = initialValueInput.trim();
        const amount = Number(value.replace(",", "."));
        if (!Number.isFinite(amount) || amount < 0 || !/^\d{1,12}(?:[.,]\d{0,2})?$/.test(value)) {
            toast.error(t("walletView.initialValueInvalid"));
            return;
        }
        try {
            await updateOpeningBalance.mutateAsync({ id: wallet.id, amount });
            toast.success(t("walletView.initialValueUpdated"));
            setEditingInitialValue(false);
        } catch {
            toast.error(t("walletView.initialValueUpdateError"));
        }
    };

    // RHF form for name/description
    const {
        control,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<SettingsFormValues>({
        resolver: zodResolver(settingsSchema),
        defaultValues: {
            name: "",
            description: "",
        },
    });

    // Seed form when wallet detail arrives / changes
    useEffect(() => {
        if (!wallet) {
            return;
        }
        reset({
            name: wallet.name,
            description: wallet.description ?? "",
        });
    }, [wallet, reset]);

    // Persist editable fields and clear dirty state
    const onSubmit = async (formData: SettingsFormValues) => {
        if (!wallet || !isOwner) {
            return;
        }

        const promise = updateWallet.mutateAsync({
            id: wallet.id,
            data: {
                name: formData.name,
                description: formData.description,
            },
        });

        toast.promise(promise, {
            loading: t("wallets.updateLoading"),
            success: (response) => getApiMessage(response, t("wallets.updateFallback")),
            error: (error) => getApiErrorMessage(error, t("common.operationError")),
        });

        await promise;
        reset(formData);
    };

    if (isLoading || !wallet) {
        return (
            <div className="min-h-0 flex-1 overflow-y-auto">
                <div className="w-full space-y-5 px-4 py-6 sm:px-7">
                    <div>
                        <SkeletonText className="mb-2 h-6 w-52" />
                        <SkeletonText className="h-4 w-72" />
                    </div>
                    <div className="grid gap-5 @2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                        <SkeletonText className="h-72 w-full rounded-2xl" />
                        <SkeletonText className="h-72 w-full rounded-2xl" />
                    </div>
                </div>
            </div>
        );
    }

    const isSaving = updateWallet.isPending || updateOpeningBalance.isPending;
    const fieldsDisabled = !isOwner || isSaving;

    return (
        <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="w-full space-y-5 px-4 py-6 sm:px-7">
                <header>
                    <h2 className="text-lg font-semibold text-light">
                        Ajustes de la billetera
                    </h2>
                    <p className="mt-1 text-sm text-helper">
                        {wallet.name}
                        {" · "}
                        {isOwner
                            ? t("wallets.settings")
                            : t("wallets.settings")}
                    </p>
                </header>

                <div className="grid items-start gap-5 @2xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
                    <div className="flex flex-col gap-5">
                        <section className="overflow-hidden rounded-2xl border border-light-10 bg-surface [background-image:var(--surface-gradient)]">
                            <div className="flex items-start justify-between gap-3 px-5 pt-4">
                                <div className="min-w-0">
                                    <h3 className="text-base font-semibold text-light">
                                        General
                                    </h3>
                                </div>
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-light-10 text-helper">
                                    <Wallet className="h-4 w-4" />
                                </span>
                            </div>

                            <form
                                onSubmit={(e) => {
                                    void handleSubmit(onSubmit)(e);
                                }}
                            >
                                <div className="space-y-4 px-5 py-5">
                                    <div className="flex flex-col gap-1.5">
                                        <Label htmlFor="walletSettingsName">Nombre</Label>
                                        <Controller
                                            name="name"
                                            control={control}
                                            render={({ field }) => (
                                                <Input
                                                    id="walletSettingsName"
                                                    placeholder="Ej. Personal"
                                                    disabled={fieldsDisabled}
                                                    readOnly={!isOwner}
                                                    {...field}
                                                />
                                            )}
                                        />
                                        {errors.name && isOwner ? (
                                            <span className="text-xs text-danger">
                                                {errors.name.message}
                                            </span>
                                        ) : null}
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <Label htmlFor="walletSettingsDescription">
                                            {t("wallets.description")}
                                        </Label>
                                        <Controller
                                            name="description"
                                            control={control}
                                            render={({ field }) => (
                                                <Textarea
                                                    id="walletSettingsDescription"
                                                    placeholder={t("wallets.descriptionPlaceholder")}
                                                    rows={3}
                                                    disabled={fieldsDisabled}
                                                    readOnly={!isOwner}
                                                    {...field}
                                                />
                                            )}
                                        />
                                        {errors.description && isOwner ? (
                                            <span className="text-xs text-danger">
                                                {errors.description.message}
                                            </span>
                                        ) : (
                                            <span className="text-xs text-helper">
                                                Visible solo para los miembros de esta
                                                billetera
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {isOwner ? (
                                    <div className="flex justify-end px-5 pb-4">
                                        <button
                                            type="submit"
                                            disabled={isSaving || !isDirty}
                                            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-transparent bg-primary px-3.5 text-sm font-medium text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Save className="h-4 w-4" />
                                            {isSaving ? t("wallets.updateLoading") : t("wallets.saveChanges")}
                                        </button>
                                    </div>
                                ) : null}
                            </form>
                        </section>

                        {isOwner ? (
                            <section className="rounded-2xl border border-danger-50/50 bg-danger-sweet/30 px-5 py-4">
                                <div className="flex items-start gap-3">
                                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-danger-50/60 text-danger">
                                        <AlertTriangle className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <h3 className="text-sm font-semibold text-light">
                                            Eliminar billetera
                                        </h3>
                                        <p className="mt-1 text-xs leading-relaxed text-helper">
                                            Se borra todo el historial de transacciones,
                                            presupuestos y miembros asociados a{" "}
                                            <span className="font-medium text-light">
                                                {wallet.name}
                                            </span>
                                            . Esta acción no se puede deshacer.
                                        </p>
                                        <button
                                            type="button"
                                            disabled={isSaving}
                                            onClick={onDeleteWallet}
                                            className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-danger-50 px-3.5 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger-sweet disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                            Eliminar billetera
                                        </button>
                                    </div>
                                </div>
                            </section>
                        ) : null}
                    </div>

                    <aside className="overflow-hidden rounded-2xl border border-light-10 bg-surface [background-image:var(--surface-gradient)]">
                        <div className="flex items-center gap-2 border-b border-light-10 px-5 py-4">
                            <Info className="h-4 w-4 text-helper" />
                            <h3 className="text-base font-semibold text-light">
                                {t("walletView.information")}
                            </h3>
                        </div>

                        <div className="space-y-5 px-5 py-4">
                            <div>
                                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-helper">
                                    Financiero
                                </p>
                                <div>
                                    <InfoRow
                                        icon={<CircleDollarSign className="h-4 w-4" />}
                                        label={t("walletView.currency")}
                                        value={wallet.currency}
                                    />
                                    <div className="flex min-h-12 items-center justify-between gap-3 border-b border-light-10 py-3 last:border-b-0">
                                        <div className="flex min-w-0 items-center gap-2.5 text-helper">
                                            <Building2 className="h-4 w-4 shrink-0" />
                                            <span className="truncate text-sm">{t("walletView.initial")}</span>
                                        </div>
                                        {editingInitialValue ? (
                                            <div className="flex min-w-0 items-center gap-1">
                                                <Input id="wallet-initial-value" placeholder="0.00" aria-label={t("walletView.initial")} autoFocus inputMode="decimal" value={initialValueInput} onChange={(event) => setInitialValueInput(event.target.value)} className="h-9 w-28 text-right" />
                                                <button type="button" aria-label={t("common.save")} disabled={updateOpeningBalance.isPending} onClick={() => void saveInitialValue()} className="rounded-md p-2 text-info hover:bg-info/10 disabled:opacity-50"><Check className="h-4 w-4" /></button>
                                                <button type="button" aria-label={t("common.cancel")} onClick={() => setEditingInitialValue(false)} className="rounded-md p-2 text-helper hover:bg-light-5"><X className="h-4 w-4" /></button>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-2 text-right">
                                                <span className="text-sm font-medium text-light">{formatCurrency(initialValue, wallet.currency)}</span>
                                                {canSetInitialValue ? <button type="button" onClick={() => { setInitialValueInput(String(initialValue)); setEditingInitialValue(true); }} className="cursor-pointer text-xs font-medium text-primary hover:text-primary-light">{t("walletView.setInitialValue")}</button> : null}
                                            </div>
                                        )}
                                    </div>
                                    <InfoRow
                                        icon={<Wallet className="h-4 w-4" />}
                                        label={t("walletView.current")}
                                        value={formatCurrency(
                                            wallet.balance,
                                            wallet.currency,
                                        )}
                                    />
                                    <InfoRow
                                        icon={<ArrowLeftRight className="h-4 w-4" />}
                                        label={t("walletView.transactions")}
                                        value={String(transactionsCount)}
                                    />
                                </div>
                            </div>

                            <div>
                                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-helper">
                                    Acceso
                                </p>
                                <div>
                                    <InfoRow
                                        icon={<Users className="h-4 w-4" />}
                                        label={t("walletView.members")}
                                        value={String(wallet.memberCount ?? 0)}
                                    />
                                    <InfoRow
                                        icon={<ShieldCheck className="h-4 w-4" />}
                                        label={t("walletView.role")}
                                        value={roleLabel(wallet.role)}
                                    />
                                </div>
                            </div>

                            <div>
                                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-helper">
                                    Actividad
                                </p>
                                <div>
                                    <InfoRow
                                        icon={<Calendar className="h-4 w-4" />}
                                        label={t("walletView.created")}
                                        value={
                                            formatterDynamicDate(wallet.createdAt) || "—"
                                        }
                                    />
                                    <InfoRow
                                        icon={<Clock className="h-4 w-4" />}
                                        label={t("walletView.updated")}
                                        value={
                                            formatterDynamicDate(wallet.updatedAt) || "—"
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    );
};
