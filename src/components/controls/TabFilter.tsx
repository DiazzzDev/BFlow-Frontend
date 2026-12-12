import { SegmentedControl } from "@/components/controls/SegmentedControl";
import { useUpdateSearchParams } from "@/hooks/useUpdateSearchParams";

type Option = {
    label: string;
    value: string;
};

interface TabFilterProps {
    options: Option[];
    selected: string;
    keyFilter: string;
    onChange?: (value: string) => void;
    responsive?: "stretch" | "scroll";
    /** @deprecated Use responsive="stretch" */
    fullWidthMobile?: boolean;
    layoutId?: string;
    fullWidth?: boolean;
}

export const TabFilter = ({
    options,
    selected,
    keyFilter,
    onChange,
    responsive,
    fullWidthMobile = false,
    layoutId,
    fullWidth = false,
}: TabFilterProps) => {
    const { params, updateSearchParams } = useUpdateSearchParams();
    const urlValue = keyFilter ? params.get(keyFilter) : null;
    const selectedOption = onChange ? selected : (urlValue ?? selected);
    const mode = responsive ?? (fullWidthMobile ? "stretch" : undefined);

    const handleChange = (value: string) => {
        if (onChange) {
            onChange(value);
            return;
        }

        updateSearchParams({ [keyFilter]: value || null }, { resetPage: true, replace: false });
    };

    return (
        <SegmentedControl
            options={options}
            selected={selectedOption}
            onChange={handleChange}
            ariaLabel={keyFilter || "Opciones"}
            layoutId={layoutId}
            fullWidth={fullWidth}
            responsive={mode}
        />
    );
};
