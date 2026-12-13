import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslation } from "react-i18next";

import { authInputClass } from "../utils/authStyles";

type PasswordInputProps = Omit<ComponentProps<"input">, "type" | "className">;

export const PasswordInput = (props: PasswordInputProps) => {
    const { t } = useTranslation();
    const [isVisible, setIsVisible] = useState(false);

    return (
        <div className="relative">
            <input {...props} type={isVisible ? "text" : "password"} className={`${authInputClass} pr-11`} />

            <button
                type="button"
                onClick={() => setIsVisible((visible) => !visible)}
                aria-label={isVisible ? t("auth.hidePassword") : t("auth.showPassword")}
                className="absolute right-1 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-helper transition-colors hover:bg-light-5 hover:text-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
            >
                {isVisible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
    );
};
