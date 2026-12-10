import { useMutation, useQueryClient } from "@tanstack/react-query";

import { authService } from "@/auth/services/authService";
import { useAuthStore } from "@/auth/authStore";

export const useLogout = () => {
    const clearSession = useAuthStore((state) => state.clearSession);
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async () => {
            await authService.logout();
        },
        onSettled: () => {
            clearSession();
            queryClient.clear();
        },
    });
};
