import { useMemo } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import StarBorder from "@/components/StarBorder";
import { pickVariant } from "../utils/upsellVariants";

type Avatar = { src?: string; name: string };

const initials = (name: string) => name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

const AvatarStack = ({ avatars, total, label }: { avatars: Avatar[]; total: number; label: string }) => {
    const shown = avatars.slice(0, 3);

    if (shown.length === 0 || total === 0) {
        return null;
    }

    return (
        <div className="mt-3 flex items-center gap-1.5">
            <div className="flex -space-x-2">
                {shown.map((avatar) => avatar.src ? (
                    <img
                        key={avatar.name}
                        src={avatar.src}
                        alt={avatar.name}
                        referrerPolicy="no-referrer"
                        className="size-6 rounded-full object-cover ring-2 ring-[var(--color-surface)]"
                    />
                ) : (
                    <span
                        key={avatar.name}
                        aria-label={avatar.name}
                        className="flex size-6 items-center justify-center rounded-full bg-neutral-700 text-[9px] font-semibold text-neutral-200 ring-2 ring-[var(--color-surface)]"
                    >
                        {initials(avatar.name)}
                    </span>
                ))}
            </div>
            <span className="text-xs text-helper">{label}</span>
        </div>
    );
};

interface ProUpsellCardProps {
    userId: string;
    onStartTrial: () => void;
    avatars?: Avatar[];
    userCount?: number;
}

export const ProUpsellCard = ({
    userId,
    onStartTrial,
    avatars = [],
    userCount = 0,
}: ProUpsellCardProps) => {
    const { t } = useTranslation();
    const variant = useMemo(() => pickVariant(userId), [userId]);

    return (
        <StarBorder
            as="div"
            role="button"
            tabIndex={0}
            onClick={onStartTrial}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onStartTrial();
                }
            }}
            color="#f97316"
            trailColor="#f97316"
            duration={7}
            thickness={0.8}
            radius={12}
            trailLength={0.18}
            stars={1}
            glow={0.12}
            sparkle={false}
            hover="brighten"
            clickPulse={false}
            theme="dark"
            backgroundColor="var(--surface-gradient)"
            textColor="var(--color-light)"
            borderColor="rgba(249, 115, 22, 0.18)"
            className="group flex h-full min-h-48 w-full cursor-pointer flex-col items-stretch gap-0 rounded-xl text-left transition-[filter] hover:brightness-105 focus-visible:outline-2 focus-visible:outline-primary"
            style={{ padding: "1rem" }}
        >
            <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-primary">BFlow Pro</span>
                <ArrowUpRight
                    className="size-5 text-primary transition-transform duration-300 ease-out group-hover:-translate-y-1.5 group-hover:translate-x-1.5 group-hover:scale-110"
                    aria-hidden="true"
                />
            </div>
            <h3 className="mt-2 text-base font-semibold leading-5 text-light">
                {t(`dashboard.upsellVariants.${variant.id}.title`)}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm font-normal leading-[18px] text-helper">
                {t(`dashboard.upsellVariants.${variant.id}.body`)}
            </p>

            <AvatarStack
                avatars={avatars}
                total={userCount}
                label={t("dashboard.proSocialProof", { count: userCount })}
            />

            <span className="relative -top-0.5 mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-medium text-primary">
                {t(`dashboard.upsellVariants.${variant.id}.cta`)}
            </span>
        </StarBorder>
    );
};
