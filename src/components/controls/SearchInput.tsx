import { Search } from "lucide-react";
import type { ChangeEvent, InputHTMLAttributes } from "react";

import { Input } from "./Input";

import { useUpdateSearchParams } from "@/hooks/useUpdateSearchParams";

export interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
    id: string;
    placeholder: string;
    paramKey?: string;
    /** When true, value/onChange are owned by the URL search param (`paramKey`). */
    syncToParams?: boolean;
}

export const SearchInput = ({
    id,
    placeholder,
    className,
    paramKey = "query",
    syncToParams = false,
    value,
    onChange,
    ...props
}: SearchInputProps) => {
    const { params, updateSearchParams } = useUpdateSearchParams();
    const paramValue = params.get(paramKey) ?? "";

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        if (!syncToParams) {
            onChange?.(event);
            return;
        }

        updateSearchParams(
            { [paramKey]: event.target.value || null },
            { resetPage: true },
        );
    };

    return (
        <div className="relative w-full min-w-0 max-w-140 flex-1">
            <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-helper"
            />
            <Input
                id={id}
                type="search"
                placeholder={placeholder}
                className={`h-10 w-full rounded-lg border-light-10 bg-surface pl-10 pr-3 text-sm shadow-none focus:bg-surface ${className || ""}`}
                value={syncToParams ? paramValue : value}
                onChange={handleChange}
                {...props}
            />
        </div>
    );
};
