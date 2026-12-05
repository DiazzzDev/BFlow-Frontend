import { SkeletonText } from "@/components/loaders/SkeletonText";

export const HistoryItemSkeleton = () => {
    return (
        <li className="flex items-center justify-between gap-3 border-b border-light-10 py-4 last:border-b-0">
            <div className="min-w-0 flex-1 space-y-2">
                <SkeletonText className="h-3.5 w-28" />
                <SkeletonText className="h-3 w-36 max-w-full" />
                <SkeletonText className="h-3 w-24" />
            </div>
            <SkeletonText className="h-3.5 w-16 shrink-0" />
        </li>
    );
};
