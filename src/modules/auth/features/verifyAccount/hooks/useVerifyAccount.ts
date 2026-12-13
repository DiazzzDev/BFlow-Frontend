import { useMutation } from "@tanstack/react-query";

import { useAuthStore } from "@/auth/authStore";

import { resendVerificationCode, verifyAccount } from "../verifyAccount.service";

interface VerifyAccountArgs {
    email: string;
    code: string;
}

export const useVerifyAccount = () => {
    const setSession = useAuthStore((state) => state.setSession);

    return useMutation({
        mutationFn: (args: VerifyAccountArgs) => verifyAccount(args),
        onSuccess: (result) => {
            if (result.status === "authenticated") {
                setSession(result.user);
            }
        },
    });
};

export const useResendCode = () => {
    return useMutation({
        mutationFn: (email: string) => resendVerificationCode(email),
    });
};
