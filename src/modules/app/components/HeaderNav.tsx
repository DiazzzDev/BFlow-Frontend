import { NavLink } from "react-router";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";

import { HEADER_NAV_LINKS } from "../utils/navItems";

export const HeaderNav = () => {
    const { t } = useTranslation();
    const prefersReducedMotion = useReducedMotion();

    return (
        <nav aria-label={t("a11y.mainNavigation")} className="hidden items-center gap-1.5 lg:flex">
            {HEADER_NAV_LINKS.map(({ to, labelKey }, index) => (
                <motion.div
                    key={to}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                        duration: prefersReducedMotion ? 0 : 0.4,
                        delay: prefersReducedMotion ? 0 : index * 0.05,
                        ease: [0.22, 1, 0.36, 1],
                    }}
                    className="motion-reduce:transform-none"
                >
                    <NavLink
                        to={to}
                        className={({ isActive }) =>
                            `app-nav-link flex h-[34px] items-center whitespace-nowrap rounded-full px-4 text-sm ${isActive ? "" : "font-normal"
                            }`
                        }
                    >
                        {t(labelKey)}
                    </NavLink>
                </motion.div>
            ))}
        </nav>
    );
};
