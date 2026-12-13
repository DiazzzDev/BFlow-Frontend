import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { RecentActivityCard } from "@/modules/app/features/dashboard/components/RecentActivityCard";
import type { RecentActivityItem } from "@/modules/app/features/dashboard/interfaces/dashboard";

import { renderWithAppProviders } from "../../../testUtils";

const activity: RecentActivityItem = {
    id: "activity-1",
    type: "INCOME",
    name: "Salary",
    description: "November payroll",
    amount: 100,
    currency: "USD",
    date: "2026-11-05",
    createdAt: "2026-11-05T10:30:00Z",
    walletName: "Personal",
    source: "recurring",
    categoryColor: "#22C55E",
    categoryIcon: "briefcase",
};

describe("RecentActivityCard", () => {
    it("uses the already-loaded item to show its detail, including description", () => {
        renderWithAppProviders(
            <RecentActivityCard
                isLoading={false}
                isError={false}
                onRetry={vi.fn()}
                activities={[activity]}
                activityType="ALL"
                activityQuery=""
                onActivityTypeChange={vi.fn()}
                onActivityQueryChange={vi.fn()}
            />,
        );

        fireEvent.click(screen.getByRole("button", { name: /salary/i }));

        expect(screen.getByText("November payroll")).toBeInTheDocument();
        expect(screen.getByText(/transaction date/i)).toBeInTheDocument();
        expect(screen.getByText(/recurring/i)).toBeInTheDocument();
    });

    it("sends search changes to the parent and renders a filtered empty state", () => {
        const onActivityQueryChange = vi.fn();
        renderWithAppProviders(
            <RecentActivityCard
                isLoading={false}
                isError={false}
                onRetry={vi.fn()}
                activities={[]}
                activityType="EXPENSE"
                activityQuery="coffee"
                onActivityTypeChange={vi.fn()}
                onActivityQueryChange={onActivityQueryChange}
            />,
        );

        fireEvent.change(screen.getByRole("searchbox"), { target: { value: "rent" } });

        expect(onActivityQueryChange).toHaveBeenCalledWith("rent");
        expect(screen.getByText(/no matches/i)).toBeInTheDocument();
    });

    it("shows a retry action instead of empty activity after a request failure", () => {
        const onRetry = vi.fn();
        renderWithAppProviders(
            <RecentActivityCard
                isLoading={false}
                isError
                onRetry={onRetry}
                activities={[]}
                activityType="ALL"
                activityQuery=""
                onActivityQueryChange={vi.fn()}
            />,
        );

        expect(screen.getByRole("alert")).toHaveTextContent(/couldn't load this information/i);
        expect(screen.queryByText(/no history yet/i)).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: "Retry" }));
        expect(onRetry).toHaveBeenCalledOnce();
    });
});
