import { SegmentedControl } from "./SegmentedControl";

interface SegmentedTab<T extends string> {
    id: T;
    label: string;
}

interface SegmentedTabsProps<T extends string> {
    tabs: Array<SegmentedTab<T>>;
    selected: T;
    onChange: (id: T) => void;
    ariaLabel?: string;
    appearance?: "default" | "classic";
    fullWidth?: boolean;
}

export const SegmentedTabs = <T extends string>({
    tabs,
    selected,
    onChange,
    ariaLabel = "Opciones",
    appearance = "default",
    fullWidth = false,
}: SegmentedTabsProps<T>) => (
    appearance === "classic" ? (
        <div
            role="tablist"
            aria-label={ariaLabel}
            className={`grid ${fullWidth ? "w-full" : "w-max"} gap-1 rounded-xl border border-light-10 bg-surface-hard/60 p-1`}
            style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
        >
            {tabs.map((tab) => {
                const isActive = selected === tab.id;

                return (
                    <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onChange(tab.id)}
                        className={`cursor-pointer whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive
                            ? "border border-light-10 bg-surface text-light shadow-sm"
                            : "border border-transparent text-helper hover:bg-light-5 hover:text-light"
                            }`}
                    >
                        {tab.label}
                    </button>
                );
            })}
        </div>
    ) : (
        <SegmentedControl
            options={tabs.map(({ id, label }) => ({ value: id, label }))}
            selected={selected}
            onChange={(value) => onChange(value as T)}
            ariaLabel={ariaLabel}
        />
    )
);
