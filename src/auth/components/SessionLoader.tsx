import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";

import { BflowLogo } from "@/components/brand/BflowLogo";

const VERIFYING_AFTER_MS = 2_700;
const SHOW_LOGIN_AFTER_MS = 9_000;

export const SessionLoader = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [isVerifying, setIsVerifying] = useState(false);
    const [canRetry, setCanRetry] = useState(false);

    useEffect(() => {
        const verifyingTimer = window.setTimeout(() => setIsVerifying(true), VERIFYING_AFTER_MS);
        const retryTimer = window.setTimeout(() => setCanRetry(true), SHOW_LOGIN_AFTER_MS);

        return () => {
            window.clearTimeout(verifyingTimer);
            window.clearTimeout(retryTimer);
        };
    }, []);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="relative flex w-full max-w-sm flex-col items-center px-6 py-8 text-center"
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/3 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full"
                style={{ background: "radial-gradient(circle, rgb(255 255 255 / 0.05), transparent 70%)" }}
            />

            <motion.div
                animate={{ opacity: [0.88, 1, 0.88], scale: [0.98, 1, 0.98] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex h-16 w-16 items-center justify-center"
            >
                <BflowLogo className="h-10 w-auto" />
            </motion.div>

            <p className="relative mt-7 text-[15px] font-medium tracking-[-0.015em] text-[#F5F5F7]">
                {t("auth.oauthSigningIn")}
            </p>
            <div className="mt-1.5 min-h-5 text-[13px] font-normal tracking-[0.005em] text-[#8E8E93]">
                <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                        key={isVerifying ? "verifying" : "preparing"}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18, ease: "easeInOut" }}
                    >
                        {t(isVerifying ? "auth.oauthVerifying" : "auth.oauthPreparing")}
                    </motion.p>
                </AnimatePresence>
            </div>

            <div
                aria-hidden="true"
                className="mt-7 h-[2px] w-36 overflow-hidden rounded-full bg-white/[0.08]"
            >
                <motion.div
                    className="h-full w-1/3 rounded-full bg-white/55"
                    animate={{ x: ["-100%", "300%"] }}
                    transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                />
            </div>

            <AnimatePresence>
                {canRetry && (
                    <motion.button
                        type="button"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={() => void navigate("/auth/login", { replace: true })}
                        className="relative mt-6 rounded-sm text-xs text-white/45 transition-colors hover:text-white/75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/50"
                    >
                        {t("auth.oauthRetryLogin")}
                    </motion.button>
                )}
            </AnimatePresence>
        </motion.div>
    );
};
