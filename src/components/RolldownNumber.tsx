import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

const isDocumentReload = typeof window !== "undefined"
    && window.performance.getEntriesByType("navigation").some(
        (entry) => (entry as PerformanceNavigationTiming).type === "reload",
    );

interface RolldownNumberProps extends Omit<HTMLMotionProps<"span">, "children" | "initial" | "animate" | "transition"> {
    value: number;
    duration?: number;
    formatValue?: (value: number) => string;
    animateOnMount?: boolean;
    rollDistance?: number;
}

interface RollingDigitProps {
    digit: number;
    startDigit: number;
    delay: number;
    duration: number;
    isMoving: boolean;
    prefersReducedMotion: boolean;
    animationKey: number;
}

const RollingDigit = ({
    digit,
    startDigit,
    delay,
    duration,
    isMoving,
    prefersReducedMotion,
    animationKey,
}: RollingDigitProps) => {
    const filterId = useId().replace(/:/g, "");

    return (
        <span
            className="rolling-digit-column relative inline-block h-[1em] w-[1ch] shrink-0 overflow-hidden align-[-0.12em] tabular-nums"
            style={{ filter: isMoving && !prefersReducedMotion ? `url(#${filterId})` : "none" }}
            aria-hidden="true"
        >
            {!prefersReducedMotion && isMoving ? (
                <svg key={`filter-${animationKey}`} className="pointer-events-none absolute h-0 w-0" aria-hidden="true" focusable="false">
                    <defs>
                        <filter id={filterId} x="-30%" y="-50%" width="160%" height="200%" colorInterpolationFilters="sRGB">
                            <feGaussianBlur in="SourceGraphic" stdDeviation="0 0">
                                <animate
                                    attributeName="stdDeviation"
                                    values="0 0; 0 1.2; 0 0"
                                    keyTimes="0; 0.12; 1"
                                    keySplines="0.35 0 0.75 0.25; 0.2 0.7 0.2 1"
                                    calcMode="spline"
                                    dur={`${Math.max(0, duration)}s`}
                                    begin={`${Math.max(0, delay)}s`}
                                    fill="freeze"
                                />
                            </feGaussianBlur>
                        </filter>
                    </defs>
                </svg>
            ) : null}
            <motion.span
                key={`rolling-digit-${animationKey}`}
                initial={isMoving ? { y: `-${startDigit * 10}%` } : false}
                animate={{ y: `-${digit * 10}%` }}
                transition={{
                    duration: !isMoving || prefersReducedMotion ? 0 : duration,
                    delay: !isMoving || prefersReducedMotion ? 0 : delay,
                    ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col leading-none"
            >
                {Array.from({ length: 10 }, (_, value) => (
                    <span key={value} className="flex h-[1em] shrink-0 items-center justify-center leading-none">
                        {value}
                    </span>
                ))}
            </motion.span>
        </span>
    );
};

/** Rolls only numeric glyphs; currency symbols and separators remain still. */
export const RolldownNumber = ({
    value,
    duration = 0.72,
    formatValue = (number) => new Intl.NumberFormat().format(Math.round(number)),
    animateOnMount = true,
    rollDistance,
    className = "",
    ...props
}: RolldownNumberProps) => {
    const prefersReducedMotion = useReducedMotion() ?? false;
    const shouldRoll = rollDistance !== undefined;
    const shouldAnimateOnLoad = useMemo(() => animateOnMount && isDocumentReload, [animateOnMount]);
    const [startValue, setStartValue] = useState(shouldRoll && shouldAnimateOnLoad ? 0 : value);
    const startsMoving = shouldRoll && shouldAnimateOnLoad && value !== 0 && !prefersReducedMotion && duration > 0;
    const [isMoving, setIsMoving] = useState(startsMoving);
    const [animationKey, setAnimationKey] = useState(0);
    const previousValue = useRef(value);
    const formattedValue = formatValue(value);
    const startDigits = Array.from(formatValue(startValue).matchAll(/\d/g), ([digit]) => Number(digit)).reverse();
    const targetDigits = Array.from(formattedValue.matchAll(/\d/g), ([digit]) => Number(digit));
    let digitOrdinal = targetDigits.length - 1;

    useLayoutEffect(() => {
        const previous = previousValue.current;
        previousValue.current = value;

        if (!shouldRoll) {
            return;
        }

        if (prefersReducedMotion) {
            setStartValue(value);
            setIsMoving(false);
            return;
        }

        if (previous === value) {
            return;
        }

        if (duration <= 0) {
            setStartValue(value);
            setIsMoving(false);
            return;
        }

        setStartValue(previous);
        setAnimationKey((key) => key + 1);
        setIsMoving(true);
    }, [duration, prefersReducedMotion, shouldRoll, value]);

    useEffect(() => {
        if (!isMoving || !shouldRoll) {
            return;
        }
        const timer = window.setTimeout(() => setIsMoving(false), duration * 1000);
        return () => window.clearTimeout(timer);
    }, [duration, isMoving, shouldRoll]);

    const digitElements = Array.from(formattedValue, (character, index) => {
        if (!/\d/.test(character)) {
            return <span key={`static-${index}`}>{character}</span>;
        }

        const ordinal = digitOrdinal--;
        const delay = Math.min(ordinal * 0.025, duration * 0.3);
        const targetDigit = Number(character);
        const actualStartDigit = startDigits[ordinal] ?? 0;
        const boundedStartDigit = rollDistance === undefined
            ? actualStartDigit
            : targetDigit >= actualStartDigit
                ? Math.max(actualStartDigit, targetDigit - rollDistance)
                : Math.min(actualStartDigit, targetDigit + rollDistance);

        return (
            <RollingDigit
                key={`digit-${index}`}
                digit={targetDigit}
                startDigit={boundedStartDigit}
                delay={delay}
                duration={Math.max(0, duration - delay)}
                isMoving={isMoving && boundedStartDigit !== targetDigit}
                prefersReducedMotion={prefersReducedMotion}
                animationKey={animationKey}
            />
        );
    });

    return (
        <motion.span {...props} className={`inline-block tabular-nums ${className}`}>
            <span aria-hidden="true">{shouldRoll ? digitElements : formattedValue}</span>
            <span className="sr-only">{formattedValue}</span>
        </motion.span>
    );
};
