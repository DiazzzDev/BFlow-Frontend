import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link, type To } from "react-router";

export type ButtonVariant =
    | "primary"
    | "secondary"
    | "outline"
    | "danger"
    | "ghost";

const VARIANT_CLASSES: Record<
    ButtonVariant,
    { enabled: string; disabled: string }
> = {
    primary: {
        enabled:
            "bg-linear-to-b from-primary to-primary-dark text-white [box-shadow:inset_0_1px_0_rgba(255,255,255,0.22)] hover:brightness-105 active:scale-[0.985]",
        disabled: "bg-primary-75 text-white shadow-none",
    },
    secondary: {
        enabled:
            "border border-light-10 bg-surface [background-image:var(--surface-gradient)] text-light shadow-sm hover:bg-light-5 active:scale-[0.985]",
        disabled: "border border-light-10 bg-surface-75 text-light shadow-none",
    },
    outline: {
        enabled:
            "border border-light-10 bg-transparent text-light hover:bg-light-5 active:scale-[0.985]",
        disabled: "border border-light-10 bg-transparent text-helper opacity-50",
    },
    danger: {
        enabled:
            "bg-danger text-white shadow-sm hover:bg-danger-dark active:scale-[0.985]",
        disabled: "bg-danger-75 text-white shadow-none",
    },
    ghost: {
        enabled:
            "bg-transparent text-helper hover:text-light active:scale-[0.985]",
        disabled: "bg-transparent text-helper opacity-50",
    },
};

// Uses `text` + optional `icon` instead of `children` for a consistent button API.
// `variant` styles color/hover; HTML `type` stays submit/button/reset.
export interface ButtonProps
    extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
    text: string;
    icon?: ReactNode;
    iconPosition?: "start" | "end";
    variant?: ButtonVariant;
    to?: To;
    href?: string;
    target?: "_blank" | "_self" | "_parent" | "_top";
    rel?: string;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
    (
        {
            type = "submit",
            variant = "primary",
            hidden = false,
            disabled = false,
            text,
            icon,
            iconPosition = "start",
            to,
            href,
            target,
            rel,
            className = "",
            ...props
        },
        ref,
    ) => {
        const variantClasses = VARIANT_CLASSES[variant];
        const stateClasses = disabled
            ? `${variantClasses.disabled} cursor-not-allowed`
            : `${variantClasses.enabled} cursor-pointer`;

        const content = (
            <>
                {icon && iconPosition === "start" && (
                    <span className="relative text-xl font-light leading-none">
                        {icon}
                    </span>
                )}
                {text}
                {icon && iconPosition === "end" && (
                    <span className="relative text-xl font-light leading-none">
                        {icon}
                    </span>
                )}
            </>
        );
        const appButtonClass = variant === "primary" ? "app-button app-primary-button" : "app-button";
        const buttonClassName = `flex items-center justify-center gap-2 rounded-lg px-6 py-2 font-sans text-sm font-medium transition-[transform,filter,background-color] duration-150 ${stateClasses} ${appButtonClass} ${className}`;

        if (to && !disabled) {
            return (
                <Link to={to} className={buttonClassName}>
                    {content}
                </Link>
            );
        }

        if (href && !disabled) {
            return (
                <a
                    href={href}
                    target={target}
                    rel={rel}
                    className={buttonClassName}
                >
                    {content}
                </a>
            );
        }

        return (
            <button
                ref={ref}
                type={type}
                hidden={hidden}
                disabled={disabled}
                className={buttonClassName}
                {...props}
            >
                {content}
            </button>
        );
    },
);

Button.displayName = "Button";
