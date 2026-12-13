import { RolldownNumber } from "@/components/RolldownNumber";
import { formatCurrency } from "@/utils/formatters/formatCurrency";

interface AmountDisplayProps {
    amount: number;
    currency: string;
    className?: string;
    decimalClassName?: string;
    numberClassName?: string;
    duration?: number;
    rollDistance?: number;
}

// Split whole vs cents so decimals render muted
export const AmountDisplay = ({
    amount,
    currency,
    className = "text-light",
    decimalClassName = "text-light-75",
    numberClassName = "",
    duration = 0.8,
    rollDistance,
}: AmountDisplayProps) => {
    const formatted = formatCurrency(amount, currency);
    const decimalIndex = formatted.lastIndexOf(".");
    const amountClassName = `mt-1.5 inline-flex items-baseline gap-0 whitespace-nowrap text-3xl font-semibold tracking-tight tabular-nums ${className}`;
    const formatWhole = (value: number) => {
        const formattedValue = formatCurrency(value, currency);
        const valueDecimalIndex = formattedValue.lastIndexOf(".");

        return valueDecimalIndex === -1 ? formattedValue : formattedValue.slice(0, valueDecimalIndex);
    };

    if (decimalIndex === -1) {
        return (
            <p className={amountClassName}>
                <RolldownNumber value={amount} formatValue={formatWhole} duration={duration} rollDistance={rollDistance} />
            </p>
        );
    }

    const cents = formatted.slice(decimalIndex);
    const decimalSeparator = cents.charAt(0);
    const decimalDigits = cents.slice(1);
    const decimalValue = Number(decimalDigits);
    const decimalRollDistance = rollDistance === undefined ? undefined : 1;
    const formatDecimals = (value: number) =>
        `${decimalSeparator}${Math.round(value).toString().padStart(decimalDigits.length, "0")}`;

    return (
        <p className={amountClassName}>
            <RolldownNumber value={amount} formatValue={formatWhole} duration={duration} rollDistance={rollDistance} className={numberClassName}/>
            <RolldownNumber
                value={decimalValue}
                formatValue={formatDecimals}
                duration={duration}
                rollDistance={decimalRollDistance}
                className={`font-medium ${decimalClassName}`}
            />
        </p>
    );
};
