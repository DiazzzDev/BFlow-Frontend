import { useMutation } from "@tanstack/react-query";

import { continueEmailLogin, login } from "../login.service";

import { useAuthStore } from "@/auth/authStore";

interface LoginArgs {
    email: string;
    password: string;
}

interface ChallengeArgs {
    email: string;
    challengeName: string;
    session: string;
    responseValue: string;
}

export const useLogin = () => {
    const setSession = useAuthStore((state) => state.setSession);

    const loginMutation = useMutation({
        mutationFn: ({ email, password }: LoginArgs) => login(email, password),
        onSuccess: (user) => {
            if (user.status === "authenticated") {setSession(user.user);}
        },
    });

    const challengeMutation = useMutation({
        mutationFn: ({ email, challengeName, session, responseValue }: ChallengeArgs) =>
            continueEmailLogin(email, challengeName, session, responseValue),
        onSuccess: (user) => {
            if (user.status === "authenticated") {setSession(user.user);}
        },
    });

    return {
        ...loginMutation,
        continueChallenge: challengeMutation.mutateAsync,
        isPending: loginMutation.isPending || challengeMutation.isPending,
    };
};
