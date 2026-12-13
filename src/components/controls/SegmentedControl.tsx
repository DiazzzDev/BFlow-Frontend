import { useId } from "react";
import { motion } from "framer-motion";

export interface SegmentedControlOption {
    label: string;
    value: string;
}

interface SegmentedControlProps {
    options: SegmentedControlOption[];
    selected: string;
    onChange: (value: string) => void;
    ariaLabel: string;
    layoutId?: string;
    fullWidth?: boolean;
    responsive?: "stretch" | "scroll";
}

export const SegmentedControl = ({
    options,
    selected,
    onChange,
    ariaLabel,
    layoutId = "segmented-control",
    fullWidth = false,
    responsive,
}: SegmentedControlProps) => {
    const instanceId = useId();
    const tabs = options.map((option) => {
        const isActive = selected === option.value;

        return (
            <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onChange(option.value)}
                className={`segmented-control-option relative isolate z-0 flex h-8 cursor-pointer items-center justify-center whitespace-nowrap rounded-full px-3 text-xs font-normal transition-colors duration-150 sm:px-4 sm:text-sm ${fullWidth || responsive === "stretch" ? "flex-1" : "shrink-0"}`}
            >
                {isActive ? (
                    <motion.span
                        layoutId={`${layoutId}-${instanceId}`}
                        transition={{ type: "spring", stiffness: 430, damping: 34 }}
                        className="segmented-control-active-pill absolute inset-0 -z-10 rounded-full"
                    />
                ) : null}
                <span className="relative">{option.label}</span>
            </button>
        );
    });

    const trackClassName = `segmented-control-track flex items-center gap-0.5 rounded-full p-1 ${fullWidth ? "min-w-0 w-full" : responsive === "stretch" ? "min-w-max w-full sm:w-max" : "min-w-max w-max"}`;

    if (responsive === "scroll") {
        return (
            <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <div role="tablist" aria-label={ariaLabel} className={trackClassName}>{tabs}</div>
            </div>
        );
    }

    return <div role="tablist" aria-label={ariaLabel} className={trackClassName}>{tabs}</div>;
};
