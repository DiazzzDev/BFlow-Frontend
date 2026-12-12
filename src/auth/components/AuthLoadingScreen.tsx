import { MotionConfig } from "framer-motion";
import { useTranslation } from "react-i18next";

import { SessionLoader } from "./SessionLoader";

export const AuthLoadingScreen = () => {
    const { t } = useTranslation();

    return (
        <MotionConfig reducedMotion="user">
            <div
                role="status"
                aria-live="polite"
                aria-label={t("a11y.loadingSession")}
                className="fixed inset-0 flex items-center justify-center bg-[#0B0C0F] px-6 text-[#F5F5F7]"
            >
                <SessionLoader />
            </div>
        </MotionConfig>
    );
};
