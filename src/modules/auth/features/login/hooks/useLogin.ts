import { useMutation } from "@tanstack/react-query";

import { login } from "../login.service";

import { useAuthStore } from "@/auth/authStore";

interface LoginArgs {
    email: string;
}

export const useLogin = () => {
    const setSession = useAuthStore((state) => state.setSession);

    return useMutation({
        mutationFn: ({ email }: LoginArgs) => login(email),
        onSuccess: (user) => {
            if (user) {setSession(user);}
        },
    });
};
