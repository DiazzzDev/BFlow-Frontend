import { UserPlus } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useGetWalletMembers } from "../../hooks/useGetWalletMembers";
import { useGetWalletSentInvitations } from "../../hooks/useGetWalletSentInvitations";
import type { WalletMember } from "../../interfaces/WalletMember";
import { WalletMembersList } from "../WalletMembersList";
import { WalletSentInvitationsHistory } from "../WalletSentInvitationsHistory";
import { isOwnerRole } from "../../utils/walletRole";

import { SkeletonText } from "@/components/loaders/SkeletonText";
import type { Wallet } from "@/modules/app/interfaces/Wallet";

interface WalletMembersPanelProps {
    wallet?: Wallet;
    isLoading: boolean;
    onInviteMember: () => void;
    onRemoveMember: (member: WalletMember) => void;
}

export const WalletMembersPanel = ({
    wallet,
    isLoading,
    onInviteMember,
    onRemoveMember,
}: WalletMembersPanelProps) => {
    const { t } = useTranslation();
    const { data: membersResponse, isLoading: isMembersLoading } = useGetWalletMembers(
        wallet?.id ?? "",
    );
    const isOwner = isOwnerRole(wallet?.role);
    const { data: sentInvitationsResponse, isLoading: isSentInvitationsLoading } =
        useGetWalletSentInvitations(isOwner ? (wallet?.id ?? "") : "");

    const members = membersResponse?.data ?? [];
    const sentInvitations = sentInvitationsResponse?.data ?? [];
    const pendingCount = sentInvitations.filter(
        (invitation) => invitation.status === "PENDING",
    ).length;

    if (isLoading || !wallet) {
        return (
            <div className="flex min-h-0 flex-1 flex-col @2xl:flex-row @2xl:overflow-hidden">
                <div className="flex min-h-0 flex-1 flex-col border-b border-light-10 px-4 py-5 sm:px-7 @2xl:border-b-0 @2xl:border-r">
                    <SkeletonText className="mb-2 h-5 w-36" />
                    <SkeletonText className="mb-6 h-4 w-48" />
                    <SkeletonText className="h-16 w-full" />
                    <SkeletonText className="mt-2 h-16 w-full" />
                </div>
                <div className="flex min-h-0 flex-1 flex-col px-4 py-5 sm:px-7">
                    <SkeletonText className="mb-2 h-5 w-44" />
                    <SkeletonText className="mb-6 h-4 w-40" />
                    <SkeletonText className="h-20 w-full" />
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-0 flex-1 flex-col @2xl:flex-row @2xl:overflow-hidden">
            <section
                className={`flex min-h-0 min-w-0 flex-1 flex-col ${isOwner
                        ? "border-b border-light-10 @2xl:border-b-0 @2xl:border-r"
                        : ""
                    }`}
            >
                <div className="flex items-start justify-between gap-3 border-b border-light-10 px-4 py-5 sm:px-7">
                    <div className="min-w-0">
                        <h2 className="text-base font-semibold text-light">
                            {t("walletView.currentMembers")}
                        </h2>
                        <p className="mt-1 text-sm text-helper">
                            {members.length} {members.length === 1 ? t("walletView.person") : t("walletView.people")} {t("walletView.withAccess")}
                        </p>
                    </div>
                    {isOwner ? (
                        <button
                            type="button"
                            onClick={onInviteMember}
                            className="inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-light-10 px-3 py-2 text-sm font-medium text-light transition-colors hover:bg-light-5"
                        >
                            <UserPlus className="h-4 w-4" />
                            {t("walletView.invite")}
                        </button>
                    ) : null}
                </div>

                <div className="px-4 py-4 sm:px-7 @2xl:min-h-0 @2xl:flex-1 @2xl:overflow-y-auto">
                    <WalletMembersList
                        members={members}
                        isLoading={isMembersLoading}
                        canManage={isOwner}
                        onRemoveMember={onRemoveMember}
                    />
                </div>
            </section>

            {isOwner ? (
                <section className="flex min-h-0 min-w-0 flex-1 flex-col">
                    <div className="border-b border-light-10 px-4 py-5 sm:px-7">
                        <h2 className="text-base font-semibold text-light">
                            {t("walletView.sentInvitations")}
                        </h2>
                        <p className="mt-1 text-sm text-helper">
                            {pendingCount > 0
                                ? `${pendingCount} ${t("walletView.pendingResponse")}`
                                : sentInvitations.length > 0
                                    ? t("walletView.invitationHistory")
                                    : t("walletView.noSentInvitations")}
                        </p>
                    </div>

                    <div className="px-4 py-4 sm:px-7 @2xl:min-h-0 @2xl:flex-1 @2xl:overflow-y-auto">
                        <WalletSentInvitationsHistory
                            invitations={sentInvitations}
                            isLoading={isSentInvitationsLoading}
                            canManage={isOwner}
                        />
                    </div>
                </section>
            ) : null}
        </div>
    );
};
