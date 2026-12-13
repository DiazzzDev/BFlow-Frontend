import { afterEach, describe, expect, it, vi } from "vitest";

import {
    clearRegistrationPassword,
    consumeRegistrationPassword,
    rememberRegistrationPassword,
} from "@/auth/services/pendingRegistrationCredentials";

describe("pending registration credentials", () => {
    afterEach(() => {
        clearRegistrationPassword();
        vi.useRealTimers();
    });

    it("normalizes the email and consumes the password once", () => {
        rememberRegistrationPassword("  Test.User@Example.com ", "Secret123!");

        expect(consumeRegistrationPassword("test.user@example.com")).toBe("Secret123!");
        expect(consumeRegistrationPassword("test.user@example.com")).toBeNull();
    });

    it("clears the password if a different email attempts to consume it", () => {
        rememberRegistrationPassword("test@example.com", "Secret123!");

        expect(consumeRegistrationPassword("other@example.com")).toBeNull();
        expect(consumeRegistrationPassword("test@example.com")).toBeNull();
    });

    it("keeps the temporary password out of localStorage and sessionStorage", () => {
        rememberRegistrationPassword("test@example.com", "Secret123!");

        expect(localStorage.length).toBe(0);
        expect(sessionStorage.length).toBe(0);
    });

    it("expires the in-memory password after ten minutes", () => {
        vi.useFakeTimers();
        rememberRegistrationPassword("test@example.com", "Secret123!");
        vi.advanceTimersByTime(10 * 60 * 1000 + 1);

        expect(consumeRegistrationPassword("test@example.com")).toBeNull();
    });
});
